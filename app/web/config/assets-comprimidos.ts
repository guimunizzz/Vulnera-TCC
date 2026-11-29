/**
 * assets-comprimidos.ts
 *
 * O QUE FAZ
 * Dois ganhos para o `vite preview`, que é como o Dockerfile serve a web (ADR-022):
 *
 *  1. No build, grava `.br` e `.gz` ao lado de cada JS/CSS/SVG/JSON de `dist/assets`
 *     (Node puro, sem dependência). Comprimir uma vez no build custa zero por requisição.
 *  2. No preview, `/assets/*` (nomes com hash do conteúdo) sai com
 *     `Cache-Control: immutable` e, se o navegador aceitar, na versão comprimida.
 *
 * POR QUE `immutable` SÓ EM /assets
 * O nome muda a cada build quando o conteúdo muda, então o navegador pode guardar
 * para sempre. O `index.html` não tem hash: segue sem cache longo, senão um deploy
 * novo não chegaria a quem já abriu a página.
 *
 * Medido em 28/11: o preview já comprimia em gzip na hora (o bundle principal saía com
 * ~177 KB); o brotli pré-gerado sai com ~154 KB e não gasta CPU por requisição. O ganho
 * maior é o cache: cada recarga revalidava 35 arquivos (25 KB), agora quase nada (~1 KB).
 */

import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";

const COMPRIMIVEIS: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
};
/** Abaixo disso o cabeçalho da compressão come o ganho. */
const MINIMO_BYTES = 1024;

/** Grava `.br`/`.gz` ao lado dos assets comprimíveis. Devolve quantos arquivos comprimiu. */
export function comprimirAssets(pastaAssets: string): number {
  if (!existsSync(pastaAssets)) return 0;
  let n = 0;
  for (const nome of readdirSync(pastaAssets)) {
    const caminho = join(pastaAssets, nome);
    if (!COMPRIMIVEIS[extname(nome)] || statSync(caminho).size < MINIMO_BYTES) continue;
    const conteudo = readFileSync(caminho);
    writeFileSync(`${caminho}.br`, brotliCompressSync(conteudo, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }));
    writeFileSync(`${caminho}.gz`, gzipSync(conteudo, { level: 9 }));
    n++;
  }
  return n;
}

interface Requisicao {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
}
interface Resposta {
  setHeader(nome: string, valor: string): unknown;
  end(corpo: Buffer): unknown;
}

/**
 * Middleware do preview. Só responde `/assets/<arquivo>` que exista; o resto segue
 * para o servidor estático do Vite (e o fallback de SPA). Caminho com `..` é recusado.
 */
export function servirAssetsComprimidos(raizDist: string) {
  const pastaAssets = normalize(join(raizDist, "assets"));
  return (req: Requisicao, res: Resposta, next: () => void): void => {
    if ((req.method !== "GET" && req.method !== "HEAD") || !req.url?.startsWith("/assets/")) return next();
    const nome = decodeURIComponent(req.url.slice("/assets/".length).split("?")[0] ?? "");
    const caminho = normalize(join(pastaAssets, nome));
    if (!nome || nome.includes("/") || !caminho.startsWith(pastaAssets + sep) || !existsSync(caminho)) return next();

    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    const tipo = COMPRIMIVEIS[extname(nome)];
    if (!tipo) return next(); // imagem/fonte: só o cache longo, o Vite serve o arquivo

    const aceita = String(req.headers["accept-encoding"] ?? "");
    const versao = /\bbr\b/.test(aceita) && existsSync(`${caminho}.br`) ? "br" : /\bgzip\b/.test(aceita) && existsSync(`${caminho}.gz`) ? "gzip" : null;
    if (!versao) return next();
    const corpo = readFileSync(`${caminho}.${versao === "br" ? "br" : "gz"}`);
    res.setHeader("Content-Type", tipo);
    res.setHeader("Content-Encoding", versao);
    res.setHeader("Vary", "Accept-Encoding");
    res.setHeader("Content-Length", String(corpo.length));
    res.end(req.method === "HEAD" ? Buffer.alloc(0) : corpo);
  };
}
