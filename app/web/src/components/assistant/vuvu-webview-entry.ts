/**
 * Página mínima da Vuvu para o WebView do app mobile: o mesmo renderizador da web, controlado por mensagens.
 * Empacotada por scripts/build-vuvu-webview.mjs; não é importada pelo app web.
 */
import { VuvuRenderer } from "./vuvu-renderer";
import type { VuvuActivity } from "./vuvu-activity";
import { VuvuVoice, type VoiceOptions, type VoiceSession, type VoiceState } from "./vuvu-voice";

interface VuvuBridge {
  setActivity(activity: VuvuActivity): void;
  setPaused(paused: boolean): void;
  /** Abre a chamada de voz com a sessão entregue pela API do Vulnera (token efêmero). */
  startVoice(session: VoiceSession, options?: VoiceOptions): void;
  stopVoice(): void;
  /** Silencia ou reativa o microfone durante a chamada. */
  setMuted(muted: boolean): void;
}
// Tipado localmente para não acrescentar campos ao `window` do app web.
const page = window as Window & {
  vuvu?: VuvuBridge;
  __VUVU_INITIAL__?: { activity?: VuvuActivity; paused?: boolean };
  ReactNativeWebView?: { postMessage(message: string): void };
};

// Só avisa "pronta", "falhou" e o estado da chamada; nenhum áudio nem dado do usuário volta ao app.
function notify(type: "ready" | "fail" | "voice" | "voice-error" | "voice-step", detail?: string) {
  const message = JSON.stringify({ source: "vuvu", type, ...(detail ? { detail: detail.slice(0, 150) } : {}) });
  if (page.ReactNativeWebView) page.ReactNativeWebView.postMessage(message);
  else if (window.parent !== window) window.parent.postMessage(message, "*");
}

const canvas = document.getElementById("vuvu") as HTMLCanvasElement;
const initial = page.__VUVU_INITIAL__ ?? {};
const renderer = VuvuRenderer.create(canvas, { onFail: () => notify("fail") });

if (!renderer) notify("fail");
else {
  let paused = !!initial.paused;
  const apply = () => renderer.setPaused(paused || document.hidden);
  renderer.setActivity(initial.activity ?? "idle");
  apply();
  new ResizeObserver(() => renderer.resize()).observe(canvas);
  document.addEventListener("visibilitychange", apply);
  // Cada estado da chamada vira uma expressão da Vuvu; ao terminar ela volta ao repouso.
  const voiceActivity: Record<VoiceState, VuvuActivity> = { connecting: "thinking", listening: "listening", thinking: "thinking", speaking: "speaking", ended: "idle" };
  let voiceOptions: VoiceOptions = {};
  const voice = new VuvuVoice({
    onState: (state) => { renderer.setActivity(voiceActivity[state]); notify("voice", state); },
    onMouth: (level) => renderer.setMouth(level),
    onError: (code) => notify("voice-error", code),
    onStep: (step) => notify("voice-step", step),
  }, { get bargeIn() { return voiceOptions.bargeIn; }, get greet() { return voiceOptions.greet; } });
  page.vuvu = {
    setActivity: (activity) => renderer.setActivity(activity),
    setPaused: (value) => { paused = value; apply(); },
    startVoice: (session, options) => { voiceOptions = options ?? {}; void voice.start(session); },
    stopVoice: () => voice.stop(),
    setMuted: (muted) => voice.setMuted(muted),
  };
  // No app mobile rodando na web a página fica num iframe isolado e recebe comandos por mensagem.
  window.addEventListener("message", (event) => {
    if (event.source !== window.parent || typeof event.data !== "string") return;
    try {
      const command = JSON.parse(event.data) as { source?: string; activity?: VuvuActivity; paused?: boolean };
      if (command.source !== "vuvu-host") return;
      if (typeof command.paused === "boolean") page.vuvu?.setPaused(command.paused);
      if (command.activity) page.vuvu?.setActivity(command.activity);
    } catch { /* mensagem de outra origem */ }
  });
  notify("ready");
}
