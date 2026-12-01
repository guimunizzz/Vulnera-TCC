/**
 * Regras puras da chamada de voz da Vuvu no app: mensagens da página, textos de estado e de erro.
 * Sem React nem rede, para serem testadas; consumidas pelo hook e pela tela de chamada.
 */
export type VoiceSession = { token: string; url: string; setup: Record<string, unknown>; maxSeconds: number };
export type VuvuCallState = "idle" | "requesting" | "connecting" | "unlock" | "listening" | "thinking" | "speaking" | "ending" | "error";
export type PageVoiceState = "connecting" | "listening" | "thinking" | "speaking" | "ended";
export type VuvuPageMessage =
  | { type: "ready" }
  | { type: "fail" }
  | { type: "voice"; state: PageVoiceState }
  | { type: "voice-error"; code: string }
  | { type: "voice-step"; step: string };

const PAGE_STATES: readonly string[] = ["connecting", "listening", "thinking", "speaking", "ended"];

/** Lê uma mensagem do WebView; qualquer coisa que não venha da página da Vuvu é ignorada. */
export function parseVuvuMessage(raw: unknown): VuvuPageMessage | null {
  if (typeof raw !== "string" || raw.length > 500) return null;
  try {
    const data = JSON.parse(raw) as { source?: unknown; type?: unknown; detail?: unknown };
    if (!data || data.source !== "vuvu") return null;
    if (data.type === "ready" || data.type === "fail") return { type: data.type };
    if (data.type === "voice" && typeof data.detail === "string" && PAGE_STATES.includes(data.detail)) return { type: "voice", state: data.detail as PageVoiceState };
    if (data.type === "voice-error" && typeof data.detail === "string") return { type: "voice-error", code: data.detail };
    if (data.type === "voice-step" && typeof data.detail === "string") return { type: "voice-step", step: data.detail };
  } catch { /* não é JSON */ }
  return null;
}

export function isVoiceSession(value: unknown): value is VoiceSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<VoiceSession>;
  return typeof session.token === "string" && typeof session.url === "string" && !!session.setup && typeof session.setup === "object"
    && typeof session.maxSeconds === "number" && Number.isFinite(session.maxSeconds);
}

const STATUS: Record<Exclude<VuvuCallState, "idle" | "error">, string> = {
  requesting: "Chamando…",
  connecting: "Chamando…",
  unlock: "Toque na Vuvu para ativar o áudio",
  listening: "Ouvindo",
  thinking: "Pensando…",
  speaking: "Falando…",
  ending: "Chamada encerrada",
};
/** Cronômetro da chamada em mm:ss (ou h:mm:ss); valores inválidos viram 00:00. */
export function formatCallTime(seconds: number): string {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const two = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(total / 3600);
  return hours ? `${hours}:${two(Math.floor(total / 60) % 60)}:${two(total % 60)}` : `${two(Math.floor(total / 60))}:${two(total % 60)}`;
}

/** A chamada já foi atendida: a cronometragem e os botões de microfone só fazem sentido nesses estados. */
export function isCallConnected(state: VuvuCallState): boolean {
  return state === "listening" || state === "thinking" || state === "speaking";
}

export function voiceStatusLabel(state: VuvuCallState): string {
  return state === "idle" || state === "error" ? "" : STATUS[state];
}

/** Erros da página (microfone, áudio, rede) em linguagem simples e sem detalhes técnicos. */
export function voiceErrorMessage(code: string): string {
  switch (code) {
    case "mic-denied": return "Não consegui usar o microfone. Libere o acesso nas configurações do aparelho e tente de novo.";
    case "stuck": return "A chamada demorou demais para começar. Tente de novo.";
    case "audio-locked": return "O áudio ficou bloqueado neste aparelho. Tente iniciar a chamada novamente.";
    case "unsupported": return "Este aparelho não conseguiu iniciar a chamada de voz.";
    case "connection": return "A chamada caiu. Verifique a conexão e tente de novo.";
    case "timeout": return "A chamada chegou ao tempo máximo. Você pode ligar de novo quando quiser.";
    default: return "Não foi possível manter a chamada. Tente novamente.";
  }
}

/** Falhas ao pedir a chamada à API, pelo status HTTP. */
export function voiceRequestErrorMessage(status: number | undefined): string {
  if (status === 429) return "Limite temporário atingido. Aguarde antes de ligar de novo.";
  if (status === 503) return "A voz da Vuvu não está disponível agora. Você ainda pode conversar por texto.";
  if (status === 403) return "Seu perfil não pode usar a chamada de voz.";
  return "Não foi possível iniciar a chamada. Tente novamente.";
}
