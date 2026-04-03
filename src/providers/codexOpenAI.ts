import { invoke } from "@tauri-apps/api/core";
import type { ProviderAdapter, ProviderSendInput, ProviderSendOutput } from "../types/olli";

type WireMessage = { role: string; content: string };
type WireAttachment = { name: string; content: string };
type WireRequest = {
  provider?: string;
  messages: WireMessage[];
  attachment: WireAttachment | null;
};

/**
 * Calls Rust → OpenAI-compatible `/chat/completions`.
 * Set `OPENAI_API_KEY` or `OLLI_OPENAI_API_KEY`; optional `OLLI_CHAT_MODEL`, `OLLI_OPENAI_BASE_URL`.
 */
export const codexOpenAIProvider: ProviderAdapter = {
  name: "codex-openai",

  async sendMessage(input: ProviderSendInput): Promise<ProviderSendOutput> {
    const messages: WireMessage[] = input.messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));
    const att = input.attachments?.[0];
    const attachment: WireAttachment | null = att?.textContent
      ? { name: att.name, content: att.textContent }
      : null;
    const text = await invoke<string>("olli_chat", {
      req: {
        provider: input.provider ?? "codex",
        messages,
        attachment,
      } satisfies WireRequest,
    });
    return { text };
  },
};
