import { invoke } from "@tauri-apps/api/core";
import type { ProviderAdapter, ProviderSendInput, ProviderSendOutput } from "../types/olli";
import {
  getStoredCodexAppServerCwd,
  getStoredCodexAppServerModel,
} from "../lib/ollieSettings";

type WireMessage = { role: string; content: string };
type WireAttachment = { name: string; content: string };

type CodexCliWireRequest = {
  messages: WireMessage[];
  attachment: WireAttachment | null;
  model: string;
  cwd: string;
};

/** No-op now that Codex mode is backed by one-shot CLI runs, not a persistent socket session. */
export function resetCodexAppServerSession(): void {
  /* no-op */
}

export const codexAppServerProvider: ProviderAdapter = {
  name: "codex-cli-bridge",

  async sendMessage(input: ProviderSendInput): Promise<ProviderSendOutput> {
    const messages: WireMessage[] = input.messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));
    const att = input.attachments?.[0];
    const attachment: WireAttachment | null = att?.textContent
      ? { name: att.name, content: att.textContent }
      : null;

    const text = await invoke<string>("olli_codex_cli_chat", {
      req: {
        messages,
        attachment,
        model: getStoredCodexAppServerModel(),
        cwd: getStoredCodexAppServerCwd(),
      } satisfies CodexCliWireRequest,
    });

    return { text };
  },
};
