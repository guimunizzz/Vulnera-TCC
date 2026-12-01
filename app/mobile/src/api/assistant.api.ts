/** Envia apenas pergunta, tela normalizada e histórico limitado à API do assistente. */
import { apiClient } from "./client";
import type { AssistantScreen } from "../lib/assistant-context";
import type { VoiceSession } from "../lib/vuvu-call";

export type AssistantHistory = { role: "user" | "assistant"; content: string };
export type AssistantResponse = { message: string; source: "gemini" | "local"; actions: { id: string; label: string }[]; providerRetryAfterSeconds?: number };
export const assistantApi = {
  chat: (question: string, screen: AssistantScreen, history: AssistantHistory[], signal: AbortSignal) =>
    apiClient.post<AssistantResponse>("/assistant/chat", { question, screen, history }, { signal }).then((response) => response.data),
  /** Pede uma chamada de voz: a API devolve um token efêmero, nunca a chave do provedor. */
  voiceSession: (screen: AssistantScreen, signal: AbortSignal) =>
    apiClient.post<VoiceSession>("/assistant/voice-session", { screen }, { signal }).then((response) => response.data),
};
