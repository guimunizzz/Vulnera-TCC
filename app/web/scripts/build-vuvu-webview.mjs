/**
 * Gera a página HTML da Vuvu usada pelo WebView do app mobile a partir do renderizador da web.
 * Uma única fonte da animação; rode `npm run build:vuvu-mobile` em app/web após mudar a Vuvu.
 */
import { build } from "esbuild";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const entry = fileURLToPath(new URL("../src/components/assistant/vuvu-webview-entry.ts", import.meta.url));
const target = fileURLToPath(new URL("../../mobile/src/components/vuvu-webview-html.ts", import.meta.url));

const result = await build({
  entryPoints: [entry],
  bundle: true,
  format: "iife",
  minify: true,
  target: ["es2020"],
  loader: { ".webp": "dataurl" },
  write: false,
  logLevel: "warning",
});
// Impede que o código empacotado feche a tag <script> antes da hora.
const script = result.outputFiles[0].text.replaceAll("</script", "<\\/script");
const html = "<!doctype html><html><head><meta charset=\"utf-8\">"
  + "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no\">"
  + "<style>html,body{margin:0;height:100%;background:transparent;overflow:hidden}canvas{display:block;width:100%;height:100%}</style>"
  + `</head><body><canvas id="vuvu"></canvas><script>${script}</script></body></html>`;

const source = `/**
 * Página da Vuvu animada para o WebView. Arquivo gerado por app/web/scripts/build-vuvu-webview.mjs — não edite à mão.
 * Contém o renderizador em camadas da web e as imagens embutidas; consumido por assistant-mascot.tsx.
 */
export type VuvuWebviewActivity = "idle" | "greeting" | "playful" | "moving" | "dragging" | "six-seven" | "thinking" | "waiting" | "answered" | "listening" | "speaking" | "error";

export const VUVU_WEBVIEW_HTML = ${JSON.stringify(html)};
`;
await writeFile(target, source);
console.log(`vuvu-webview-html.ts: ${(source.length / 1024).toFixed(0)} KB`);
