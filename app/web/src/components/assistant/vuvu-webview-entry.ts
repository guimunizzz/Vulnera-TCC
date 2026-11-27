/**
 * Página mínima da Vuvu para o WebView do app mobile: o mesmo renderizador da web, controlado por mensagens.
 * Empacotada por scripts/build-vuvu-webview.mjs; não é importada pelo app web.
 */
import { VuvuRenderer } from "./vuvu-renderer";
import type { VuvuActivity } from "./vuvu-activity";

interface VuvuBridge {
  setActivity(activity: VuvuActivity): void;
  setPaused(paused: boolean): void;
}
// Tipado localmente para não acrescentar campos ao `window` do app web.
const page = window as Window & {
  vuvu?: VuvuBridge;
  __VUVU_INITIAL__?: { activity?: VuvuActivity; paused?: boolean };
  ReactNativeWebView?: { postMessage(message: string): void };
};

// Só avisa "pronta" ou "falhou"; nenhum dado do usuário sai da página.
function notify(type: "ready" | "fail") {
  const message = JSON.stringify({ source: "vuvu", type });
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
  page.vuvu = {
    setActivity: (activity) => renderer.setActivity(activity),
    setPaused: (value) => { paused = value; apply(); },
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
