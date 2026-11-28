/**
 * Configuração opcional da voz da Vuvu (Gemini Live), desligada por padrão.
 * Reaproveita a chave GEMINI_API_KEY do assistente; consumida pela factory e pelo gateway de voz.
 */
import { EnvKeys } from "./enum/EnvKeys";
import { EnvVar } from "./EnvVar";

export interface AssistantVoiceConfig {
  enabled: boolean;
  apiKey: string;
  model: string;
  voice: string;
  /** Como o nome da plataforma é escrito para o modelo falar (ajuste de pronúncia); padrão "Vúlnera". */
  nameSpelling?: string;
  /** Duração máxima de uma chamada; o token expira junto, então a sessão não passa disso. */
  maxSeconds: number;
  timeoutMs: number;
}

export function loadAssistantVoiceConfig(): AssistantVoiceConfig {
  const seconds = Number(EnvVar.getOptional(EnvKeys.ASSISTANT_VOICE_MAX_SECONDS, "300"));
  return {
    enabled: EnvVar.getOptional(EnvKeys.ASSISTANT_VOICE_ENABLED, "false").trim() === "true",
    apiKey: EnvVar.getOptional(EnvKeys.GEMINI_API_KEY, "").trim(),
    model: EnvVar.getOptional(EnvKeys.GEMINI_LIVE_MODEL, "").trim(),
    voice: EnvVar.getOptional(EnvKeys.GEMINI_LIVE_VOICE, "Leda").trim(),
    nameSpelling: EnvVar.getOptional(EnvKeys.ASSISTANT_VOICE_NAME, "Vúlnera").trim(),
    maxSeconds: Number.isFinite(seconds) && seconds >= 30 && seconds <= 900 ? Math.floor(seconds) : 300,
    timeoutMs: 10_000,
  };
}
