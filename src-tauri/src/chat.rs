use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::process::Command;
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Deserialize)]
pub struct OlliChatMessage {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Deserialize)]
pub struct OlliAttachment {
    pub name: String,
    pub content: String,
}

#[derive(Debug, Deserialize)]
pub struct OlliChatRequest {
    /// `codex` | `claude` | `gemini` | `copilot`
    pub provider: Option<String>,
    pub messages: Vec<OlliChatMessage>,
    pub attachment: Option<OlliAttachment>,
}

#[derive(Debug, Deserialize)]
pub struct OlliCodexCliChatRequest {
    pub messages: Vec<OlliChatMessage>,
    pub attachment: Option<OlliAttachment>,
    pub model: Option<String>,
    pub cwd: Option<String>,
}

#[derive(Serialize)]
struct OpenAIMessage {
    role: String,
    content: String,
}

#[derive(Serialize)]
struct ChatCompletionBody {
    model: String,
    messages: Vec<OpenAIMessage>,
}

#[derive(Deserialize)]
struct ChatCompletionResponse {
    choices: Vec<Choice>,
}

#[derive(Deserialize)]
struct Choice {
    message: Msg,
}

#[derive(Deserialize)]
struct Msg {
    content: String,
}

#[derive(Serialize)]
struct AnthropicMessage {
    role: String,
    content: String,
}

#[derive(Serialize)]
struct AnthropicBody {
    model: String,
    max_tokens: u32,
    system: String,
    messages: Vec<AnthropicMessage>,
}

#[derive(Deserialize)]
struct AnthropicResponse {
    content: Vec<AnthropicContentBlock>,
}

#[derive(Deserialize)]
struct AnthropicContentBlock {
    #[serde(default, rename = "type")]
    #[allow(dead_code)]
    block_type: String,
    #[serde(default)]
    text: Option<String>,
}

#[derive(Serialize)]
struct GeminiPart {
    text: String,
}

#[derive(Serialize)]
struct GeminiContent {
    role: String,
    parts: Vec<GeminiPart>,
}

#[derive(Serialize)]
struct GeminiSystem {
    parts: Vec<GeminiPart>,
}

#[derive(Serialize)]
struct GeminiBody {
    #[serde(rename = "systemInstruction", skip_serializing_if = "Option::is_none")]
    system_instruction: Option<GeminiSystem>,
    contents: Vec<GeminiContent>,
}

#[derive(Deserialize)]
struct GeminiResponse {
    candidates: Option<Vec<GeminiCandidate>>,
}

#[derive(Deserialize)]
struct GeminiCandidate {
    content: Option<GeminiCandidateContent>,
}

#[derive(Deserialize)]
struct GeminiCandidateContent {
    parts: Option<Vec<GeminiPartResponse>>,
}

#[derive(Deserialize)]
struct GeminiPartResponse {
    text: Option<String>,
}

const MAX_FILE_BYTES: u64 = 400_000;

static TEXT_EXTENSIONS: &[&str] = &[
    "txt", "md", "json", "csv", "rs", "ts", "tsx", "js", "jsx", "mjs", "cjs", "py", "html", "htm",
    "css", "scss", "less", "toml", "yaml", "yml", "xml", "log", "sh", "bash", "zsh", "env",
    "gitignore", "dockerignore", "vue", "svelte", "go", "java", "kt", "c", "h", "cpp", "hpp", "cs",
    "rb", "php", "swift", "sql", "pdf",
];

const SYSTEM_OLLI: &str = "You are Olli, a small playful desktop companion. The user talks to you—not to a faceless API. \
Be warm, concise, and a little cute unless they need technical depth. \
When they attached a file, its contents were included in their message: answer about that file clearly.";

fn build_codex_cli_prompt(req: &OlliCodexCliChatRequest) -> String {
    let mut out = String::from(
        "You are Olli, the user's desktop companion. Reply directly as Olli. Be concise unless depth is needed.\n\nConversation so far:\n",
    );
    for m in &req.messages {
        let role = match m.role.as_str() {
            "assistant" => "Assistant",
            "system" => "System",
            _ => "User",
        };
        out.push_str(&format!("{role}: {}\n\n", m.content.trim()));
    }
    if let Some(att) = &req.attachment {
        out.push_str(&format!(
            "Attached file: {}\n---\n{}\n---\n\n",
            att.name, att.content
        ));
    }
    out.push_str("Continue the conversation by replying to the latest user message only.");
    out
}

fn codex_last_message_path() -> PathBuf {
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    std::env::temp_dir().join(format!("olli-codex-last-message-{stamp}.txt"))
}

#[tauri::command]
pub async fn olli_codex_cli_chat(req: OlliCodexCliChatRequest) -> Result<String, String> {
    let prompt = build_codex_cli_prompt(&req);
    let model = req
        .model
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "gpt-4o".to_string());
    let cwd = req
        .cwd
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| ".".to_string());

    tokio::task::spawn_blocking(move || {
        let output_path = codex_last_message_path();
        let mut cmd = Command::new("codex");
        cmd.arg("exec")
            .arg("--skip-git-repo-check")
            .arg("--sandbox")
            .arg("read-only")
            .arg("--model")
            .arg(&model)
            .arg("--cd")
            .arg(&cwd)
            .arg("--output-last-message")
            .arg(&output_path)
            .arg(&prompt);

        let output = cmd.output().map_err(|e| {
            format!(
                "Could not start Codex CLI. Make sure `codex` is installed and available in PATH. {e}"
            )
        })?;

        let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
        let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
        let file_text = std::fs::read_to_string(&output_path)
            .unwrap_or_default()
            .trim()
            .to_string();
        let _ = std::fs::remove_file(&output_path);

        if output.status.success() {
            if !file_text.is_empty() {
                return Ok(file_text);
            }
            if !stdout.is_empty() {
                return Ok(stdout);
            }
            return Ok("(Codex finished without emitting a text reply.)".to_string());
        }

        let detail = if !stderr.is_empty() {
            stderr
        } else if !stdout.is_empty() {
            stdout
        } else {
            format!("Codex exited with status {}", output.status)
        };
        Err(format!("Codex CLI request failed: {detail}"))
    })
    .await
    .map_err(|e| format!("Codex CLI task failed: {e}"))?
}

/// Default folder for Codex app-server `thread/start` when the user hasn’t set one (macOS/Linux `HOME`, Windows `USERPROFILE`).
#[tauri::command]
pub fn olli_home_dir() -> Result<String, String> {
    std::env::var("HOME")
        .or_else(|_| std::env::var("USERPROFILE"))
        .map_err(|_| "Could not resolve home directory.".to_string())
}

/// Read a small text-ish file from an absolute path (e.g. from native file drop).
#[tauri::command]
pub fn read_text_file(path: String) -> Result<String, String> {
    let p = std::path::Path::new(&path);
    let ext = p
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_lowercase();
    if !TEXT_EXTENSIONS.iter().any(|e| *e == ext.as_str()) {
        return Err(format!(
            "Olli can only read text-based files for now (got .{ext}). Try .txt, .md, or code files."
        ));
    }
    let meta = std::fs::metadata(&path).map_err(|e| e.to_string())?;
    if meta.len() > MAX_FILE_BYTES {
        return Err(format!(
            "That file’s a bit big for me right now (max {} KB).",
            MAX_FILE_BYTES / 1000
        ));
    }
    std::fs::read_to_string(&path).map_err(|e| e.to_string())
}

fn apply_attachment_to_openai(messages: &mut Vec<OpenAIMessage>, att: &OlliAttachment) {
    let block = format!(
        "--- Attached file: {} ---\n{}\n--- end file ---",
        att.name, att.content
    );
    if let Some(last) = messages.iter_mut().rev().find(|m| m.role == "user") {
        last.content = format!("{}\n\n{}", last.content, block);
    } else {
        messages.push(OpenAIMessage {
            role: "user".to_string(),
            content: block,
        });
    }
}

fn build_openai_messages(req: &OlliChatRequest) -> Vec<OpenAIMessage> {
    let mut messages: Vec<OpenAIMessage> = vec![OpenAIMessage {
        role: "system".to_string(),
        content: SYSTEM_OLLI.to_string(),
    }];
    for m in &req.messages {
        let role = match m.role.as_str() {
            "user" | "assistant" | "system" => m.role.clone(),
            _ => continue,
        };
        messages.push(OpenAIMessage {
            role,
            content: m.content.clone(),
        });
    }
    if let Some(att) = &req.attachment {
        apply_attachment_to_openai(&mut messages, att);
    }
    messages
}

async fn openai_compatible_chat(
    base: &str,
    key: &str,
    model: &str,
    req: &OlliChatRequest,
) -> Result<String, String> {
    let messages = build_openai_messages(req);
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(120))
        .build()
        .map_err(|e| e.to_string())?;
    let url = format!("{}/chat/completions", base.trim_end_matches('/'));
    let body = ChatCompletionBody {
        model: model.to_string(),
        messages,
    };
    let res = client
        .post(&url)
        .header("Authorization", format!("Bearer {}", key))
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Network error: {}", e))?;
    if !res.status().is_success() {
        let t = res.text().await.unwrap_or_default();
        return Err(format!("Provider error: {}", t));
    }
    let parsed: ChatCompletionResponse = res.json().await.map_err(|e| e.to_string())?;
    parsed
        .choices
        .into_iter()
        .next()
        .map(|c| c.message.content)
        .ok_or_else(|| "Empty response from provider".to_string())
}

async fn anthropic_chat(req: &OlliChatRequest) -> Result<String, String> {
    let key = std::env::var("ANTHROPIC_API_KEY").map_err(|_| {
        "Set ANTHROPIC_API_KEY for Claude. Get a key at console.anthropic.com.".to_string()
    })?;
    let model = std::env::var("OLLI_CLAUDE_MODEL")
        .unwrap_or_else(|_| "claude-3-5-haiku-20241022".to_string());
    let mut messages: Vec<AnthropicMessage> = vec![];
    for m in &req.messages {
        let role = match m.role.as_str() {
            "user" => "user",
            "assistant" => "assistant",
            _ => continue,
        };
        messages.push(AnthropicMessage {
            role: role.to_string(),
            content: m.content.clone(),
        });
    }
    if let Some(att) = &req.attachment {
        let block = format!(
            "--- Attached file: {} ---\n{}\n--- end file ---",
            att.name, att.content
        );
        if let Some(last) = messages.iter_mut().rev().find(|m| m.role == "user") {
            last.content = format!("{}\n\n{}", last.content, block);
        } else {
            messages.push(AnthropicMessage {
                role: "user".to_string(),
                content: block,
            });
        }
    }
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(120))
        .build()
        .map_err(|e| e.to_string())?;
    let body = AnthropicBody {
        model,
        max_tokens: 4096,
        system: SYSTEM_OLLI.to_string(),
        messages,
    };
    let res = client
        .post("https://api.anthropic.com/v1/messages")
        .header("x-api-key", key)
        .header("anthropic-version", "2023-06-01")
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Network error: {}", e))?;
    if !res.status().is_success() {
        let t = res.text().await.unwrap_or_default();
        return Err(format!("Anthropic error: {}", t));
    }
    let parsed: AnthropicResponse = res.json().await.map_err(|e| e.to_string())?;
    let text: String = parsed
        .content
        .into_iter()
        .filter_map(|b| b.text)
        .collect::<Vec<_>>()
        .join("\n");
    if text.is_empty() {
        return Err("Empty response from Claude".to_string());
    }
    Ok(text)
}

async fn gemini_chat(req: &OlliChatRequest) -> Result<String, String> {
    let key = std::env::var("GEMINI_API_KEY")
        .or_else(|_| std::env::var("GOOGLE_API_KEY"))
        .map_err(|_| {
            "Set GEMINI_API_KEY (or GOOGLE_API_KEY) for Gemini. See Google AI Studio.".to_string()
        })?;
    let model = std::env::var("OLLI_GEMINI_MODEL").unwrap_or_else(|_| "gemini-2.0-flash".to_string());
    let mut contents: Vec<GeminiContent> = vec![];
    for m in &req.messages {
        let role = match m.role.as_str() {
            "user" => "user",
            "assistant" => "model",
            _ => continue,
        };
        contents.push(GeminiContent {
            role: role.to_string(),
            parts: vec![GeminiPart {
                text: m.content.clone(),
            }],
        });
    }
    if let Some(att) = &req.attachment {
        let block = format!(
            "--- Attached file: {} ---\n{}\n--- end file ---",
            att.name, att.content
        );
        if let Some(last) = contents.iter_mut().rev().find(|c| c.role == "user") {
            if let Some(p) = last.parts.first_mut() {
                p.text = format!("{}\n\n{}", p.text, block);
            }
        } else {
            contents.push(GeminiContent {
                role: "user".to_string(),
                parts: vec![GeminiPart { text: block }],
            });
        }
    }
    if contents.is_empty() {
        return Err("No messages to send to Gemini.".to_string());
    }
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(120))
        .build()
        .map_err(|e| e.to_string())?;
    let url = format!(
        "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent?key={}",
        model, key
    );
    let body = GeminiBody {
        system_instruction: Some(GeminiSystem {
            parts: vec![GeminiPart {
                text: SYSTEM_OLLI.to_string(),
            }],
        }),
        contents,
    };
    let res = client
        .post(&url)
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Network error: {}", e))?;
    if !res.status().is_success() {
        let t = res.text().await.unwrap_or_default();
        return Err(format!("Gemini error: {}", t));
    }
    let parsed: GeminiResponse = res.json().await.map_err(|e| e.to_string())?;
    let text = parsed
        .candidates
        .and_then(|c| c.into_iter().next())
        .and_then(|c| c.content)
        .and_then(|c| c.parts)
        .map(|parts| {
            parts
                .into_iter()
                .filter_map(|p| p.text)
                .collect::<Vec<_>>()
                .join("\n")
        })
        .unwrap_or_default();
    if text.is_empty() {
        return Err("Empty response from Gemini".to_string());
    }
    Ok(text)
}

async fn codex_openai_chat(req: &OlliChatRequest) -> Result<String, String> {
    let key = std::env::var("OLLI_OPENAI_API_KEY")
        .or_else(|_| std::env::var("OPENAI_API_KEY"))
        .map_err(|_| {
            "No API key found. Set OPENAI_API_KEY or OLLI_OPENAI_API_KEY for Codex / OpenAI."
                .to_string()
        })?;
    let base = std::env::var("OLLI_OPENAI_BASE_URL")
        .unwrap_or_else(|_| "https://api.openai.com/v1".to_string());
    let model = std::env::var("OLLI_CHAT_MODEL").unwrap_or_else(|_| "gpt-4o-mini".to_string());
    openai_compatible_chat(&base, &key, &model, req).await
}

async fn copilot_openai_chat(req: &OlliChatRequest) -> Result<String, String> {
    let key = std::env::var("OLLI_COPILOT_API_KEY").map_err(|_| {
        "Set OLLI_COPILOT_API_KEY for Copilot. Use a GitHub token or your enterprise proxy’s API key."
            .to_string()
    })?;
    let base = std::env::var("OLLI_COPILOT_BASE_URL").map_err(|_| {
        "Set OLLI_COPILOT_BASE_URL to an OpenAI-compatible Chat Completions endpoint (e.g. your Copilot proxy)."
            .to_string()
    })?;
    let model = std::env::var("OLLI_COPILOT_MODEL").unwrap_or_else(|_| "gpt-4".to_string());
    openai_compatible_chat(&base, &key, &model, req).await
}

#[tauri::command]
pub async fn olli_chat(req: OlliChatRequest) -> Result<String, String> {
    let p = req
        .provider
        .as_deref()
        .map(|s| s.to_lowercase())
        .unwrap_or_else(|| "codex".to_string());
    match p.as_str() {
        "claude" | "anthropic" => anthropic_chat(&req).await,
        "gemini" | "google" => gemini_chat(&req).await,
        "copilot" | "github" => copilot_openai_chat(&req).await,
        "codex" | "openai" | _ => codex_openai_chat(&req).await,
    }
}
