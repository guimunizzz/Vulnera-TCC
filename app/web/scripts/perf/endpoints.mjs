// Uso (stack de pé): node scripts/perf/endpoints.mjs <rótulo> <scanId concluído> <saída.json>
// Latência (mediana de 5) e bytes no fio por endpoint, pedindo gzip como o navegador.
import http from "node:http"; import zlib from "node:zlib"; import { writeFileSync } from "node:fs";
const [, , rotulo, scanId, saida] = process.argv;
const ROTAS = ["applications", "code-imports", "companies", "dast-schedules", "dast/scans", `dast/scans/${scanId}`, `dast/scans/${scanId}/assets`, `dast/scans/${scanId}/findings`, `dast/scans/${scanId}/sensors`, "dast/scans/status", "notifications/unread-count", "projects", "saved-queries", "subscriptions/active", "threat-intel/overview", "users", "vulnerabilities?page=1&limit=20", "vulnerabilities?page=1&limit=100"];
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));
function get(caminho, token) {
  return new Promise((ok, erro) => {
    const t0 = process.hrtime.bigint();
    http.get({ host: "localhost", port: 3001, path: `/api/${caminho}`, headers: { Authorization: `Bearer ${token}`, "Accept-Encoding": "gzip, br" } }, (res) => {
      const partes = []; res.on("data", (c) => partes.push(c));
      res.on("end", () => { const fio = Buffer.concat(partes); const enc = res.headers["content-encoding"]; const corpo = enc === "gzip" ? zlib.gunzipSync(fio) : enc === "br" ? zlib.brotliDecompressSync(fio) : fio; ok({ status: res.statusCode, ms: Number(process.hrtime.bigint() - t0) / 1e6, fio: fio.length, corpo: corpo.length, gzipPossivel: zlib.gzipSync(corpo).length, enc: enc ?? "-" }); });
    }).on("error", erro);
  });
}
const login = await (await fetch("http://localhost:3001/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "admin@vulnera.local", password: "admin12345" }) })).json();
const linhas = [];
for (const r of ROTAS) {
  const amostras = [];
  for (let i = 0; i < 5; i++) { await dorme(1100); amostras.push(await get(r, login.accessToken)); }
  const ms = amostras.map((a) => a.ms).sort((a, b) => a - b); const a = amostras[0];
  linhas.push({ rota: r.replace(scanId, ":id"), status: a.status, mediana: +ms[2].toFixed(1), max: +ms[4].toFixed(1), fioKB: +(a.fio / 1024).toFixed(1), corpoKB: +(a.corpo / 1024).toFixed(1), gzipKB: +(a.gzipPossivel / 1024).toFixed(1), enc: a.enc });
}
writeFileSync(saida, JSON.stringify({ rotulo, linhas }, null, 1));
console.log(`${rotulo}`); for (const l of linhas) console.log(`${l.rota.padEnd(34)} ${l.status} mediana ${String(l.mediana).padStart(6)} ms  máx ${String(l.max).padStart(6)}  fio ${String(l.fioKB).padStart(6)} KB (corpo ${l.corpoKB}, gzip daria ${l.gzipKB}) ${l.enc}`);
const tot = linhas.reduce((s, l) => ({ fio: s.fio + l.fioKB, corpo: s.corpo + l.corpoKB }), { fio: 0, corpo: 0 }); console.log(`TOTAL fio ${tot.fio.toFixed(1)} KB · corpo ${tot.corpo.toFixed(1)} KB`);
