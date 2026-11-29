// Uso (stack de pé, em app/web): node scripts/perf/navegacao.mjs <rótulo> <scanId concluído> <saída.json> [800|3000]
// Medidor de navegação (28/11): mesmo roteiro antes e depois dos ganhos rápidos.
// Navega DENTRO do SPA (pushState + popstate, como o clique no menu) e mede, por página:
// requisições à API, 429, bytes transferidos e tempo até a rede ficar parada.
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";
const [, , rotulo, scanId] = process.argv;
const SILENCIO = Number(process.argv[5] ?? 3000); // 800 = quem clica rápido no menu; 3000 = navegação pausada
const urls = new Set();
const BASE = "http://localhost:8086";
const PAGINAS = ["/dashboard", "/findings", "/sast-sca", "/dast", `/dast/scans/${scanId}`, "/projects", "/threat-intel", "/remediation", "/applications", "/findings"];
const browser = await chromium.launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();
const voo = new Set(); let reqs = []; let ultimoFim = Date.now();
const ehApi = (u) => u.includes(":3001/api/");
page.on("request", (r) => { if (ehApi(r.url())) voo.add(r); });
const fim = async (r) => { if (!ehApi(r.url())) return; voo.delete(r); ultimoFim = Date.now(); const resp = await r.response().catch(() => null); const tam = await r.sizes().catch(() => ({ responseBodySize: 0, responseHeadersSize: 0 })); urls.add(r.url().split('/api/')[1].split('?')[0].replace(/c[a-z0-9]{24}/g, ':id')); reqs.push({ url: r.url().split("/api/")[1], status: resp?.status() ?? 0, bytes: tam.responseBodySize + tam.responseHeadersSize }); };
page.on("requestfinished", fim); page.on("requestfailed", fim);
async function parado(t0) { // rede parada por 3 s (cobre a nova tentativa depois de um 429); máx. 30 s
  for (;;) { await page.waitForTimeout(100); if (voo.size === 0 && Date.now() - Math.max(ultimoFim, t0) > SILENCIO) return Math.max(0, ultimoFim - t0); if (Date.now() - t0 > 30_000) return 30_000; }
}
// --- Assets: frio e quente
const assets = []; const ouvirAssets = async (r) => { if (ehApi(r.url()) || !r.url().startsWith(BASE)) return; const s = await r.sizes().catch(() => null); const resp = await r.response().catch(() => null); assets.push({ status: resp?.status() ?? 0, bytes: s ? s.responseBodySize + s.responseHeadersSize : 0 }); };
page.on("requestfinished", ouvirAssets);
let t0 = Date.now(); await page.goto(`${BASE}/login`, { waitUntil: "networkidle" }); const frio = { ms: Date.now() - t0, n: assets.length, kb: Math.round(assets.reduce((a, x) => a + x.bytes, 0) / 1024) };
assets.length = 0; t0 = Date.now(); await page.reload({ waitUntil: "networkidle" }); const quente = { ms: Date.now() - t0, n: assets.length, kb: Math.round(assets.reduce((a, x) => a + x.bytes, 0) / 1024) };
page.off("requestfinished", ouvirAssets);
// --- Login
await page.getByLabel(/e-mail/i).fill("admin@vulnera.local");
await page.locator('input[name="password"]').fill("admin12345");
await page.getByRole("button", { name: /entrar/i }).click();
await page.waitForURL(/\/(dashboard|onboarding)/); await parado(Date.now());
const navegar = (p) => page.evaluate((p) => { history.pushState({}, "", p); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }, p);
const resultado = { rotulo, frio, quente, voltas: [] };
for (const [i, espera] of [[1, 0], [2, 0], [3, 40_000]].map(([v, e]) => [v, e])) {
  if (espera) await page.waitForTimeout(espera);
  const volta = [];
  for (const p of PAGINAS) {
    reqs = []; const t = Date.now(); await navegar(p);
    await page.waitForTimeout(150); const carregando = await page.getByText(/^Carregando/).filter({ visible: true }).count();
    const ms = await parado(t);
    volta.push({ p, ms, req: reqs.length, r429: reqs.filter((r) => r.status === 429).length, kb: +(reqs.reduce((a, r) => a + r.bytes, 0) / 1024).toFixed(1), carregando });
  }
  resultado.voltas.push(volta);
}
await browser.close();
resultado.urls = [...urls].sort();
writeFileSync(process.argv[4], JSON.stringify(resultado, null, 1));
const soma = (v, k) => v.reduce((a, x) => a + x[k], 0);
console.log(`${rotulo} | assets frio ${frio.n} arq/${frio.kb} KB/${frio.ms} ms · quente ${quente.n} arq/${quente.kb} KB/${quente.ms} ms`);
resultado.voltas.forEach((v, i) => console.log(`volta ${i + 1}: req ${soma(v, "req")} · 429 ${soma(v, "r429")} · ${soma(v, "kb").toFixed(0)} KB · tempo ${soma(v, "ms")} ms · telas "Carregando" ${soma(v, "carregando")}`));
