/** Desktop presence + task expression (body layer). */
export type OlliState =
  | "idle"
  | "hover"
  | "listening"
  | "thinking"
  | "receiving"
  | "responding"
  | "sleeping";

export type OlliMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: number;
};

export type AttachedItem = {
  id: string;
  kind: "file" | "image" | "text";
  name: string;
  path?: string;
  textContent?: string;
};

export type OlliProviderId = "codex" | "codex-app" | "claude" | "gemini" | "copilot";

export type ProviderSendInput = {
  messages: OlliMessage[];
  attachments?: AttachedItem[];
  /** Routed in Rust (`olli_chat`). */
  provider?: OlliProviderId;
};

export type ProviderSendOutput = { text: string };

/** First real provider: OpenAI-compatible HTTP (Codex / Chat API keys). */
export interface ProviderAdapter {
  name: string;
  sendMessage(input: ProviderSendInput): Promise<ProviderSendOutput>;
}
