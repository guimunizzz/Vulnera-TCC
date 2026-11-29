/**
 * assets-comprimidos.test.ts — `config/assets-comprimidos.ts` (ganho de desempenho de 28/11).
 *
 *   ASC-01  o build grava .br/.gz só para JS/CSS/SVG/JSON acima de 1 KB
 *   ASC-02  /assets com brotli aceito: devolve o .br com cabeçalhos e cache imutável
 *   ASC-03  só gzip aceito: devolve o .gz; nada aceito: cache longo e segue para o Vite
 *   ASC-04  fora de /assets, arquivo inexistente, `..` e POST seguem para o Vite sem cabeçalho
 *   ASC-05  HEAD responde os cabeçalhos com corpo vazio
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brotliDecompressSync, gunzipSync } from "node:zlib";
import { comprimirAssets, servirAssetsComprimidos } from "../../config/assets-comprimidos";

let dist = "";
const GRANDE = "console.log('vulnera');\n".repeat(200);

beforeAll(() => {
  dist = mkdtempSync(join(tmpdir(), "vulnera-dist-"));
  mkdirSync(join(dist, "assets"));
  writeFileSync(join(dist, "assets", "index-abc123.js"), GRANDE);
  writeFileSync(join(dist, "assets", "pequeno-abc123.css"), "a{b:c}");
  writeFileSync(join(dist, "assets", "logo-abc123.png"), Buffer.alloc(4096));
  writeFileSync(join(dist, "segredo.txt"), "fora de assets");
  comprimirAssets(join(dist, "assets"));
});
afterAll(() => rmSync(dist, { recursive: true, force: true }));

function chamar(url: string, encoding = "", method = "GET") {
  const headers: Record<string, string> = {};
  let corpo: Buffer | null = null;
  const next = vi.fn();
  servirAssetsComprimidos(dist)(
    { method, url, headers: { "accept-encoding": encoding } },
    { setHeader: (n: string, v: string) => (headers[n.toLowerCase()] = v), end: (b: Buffer) => (corpo = b) },
    next,
  );
  return { headers, corpo: corpo as Buffer | null, seguiu: next.mock.calls.length === 1 };
}

describe("assets comprimidos", () => {
  it("ASC-01 comprime só o que vale a pena", () => {
    expect(existsSync(join(dist, "assets", "index-abc123.js.br"))).toBe(true);
    expect(existsSync(join(dist, "assets", "index-abc123.js.gz"))).toBe(true);
    expect(existsSync(join(dist, "assets", "pequeno-abc123.css.gz"))).toBe(false); // < 1 KB
    expect(existsSync(join(dist, "assets", "logo-abc123.png.gz"))).toBe(false); // já comprimido
  });

  it("ASC-02 brotli tem preferência e o cache é imutável", () => {
    const r = chamar("/assets/index-abc123.js?v=1", "gzip, deflate, br");
    expect(r.seguiu).toBe(false);
    expect(r.headers).toMatchObject({ "content-encoding": "br", "content-type": "text/javascript; charset=utf-8", vary: "Accept-Encoding", "cache-control": "public, max-age=31536000, immutable" });
    expect(brotliDecompressSync(r.corpo!).toString()).toBe(GRANDE);
  });

  it("ASC-03 só gzip devolve .gz; sem compressão segue para o Vite com cache longo", () => {
    const gz = chamar("/assets/index-abc123.js", "gzip");
    expect(gz.headers["content-encoding"]).toBe("gzip");
    expect(gunzipSync(gz.corpo!).toString()).toBe(GRANDE);

    const nada = chamar("/assets/index-abc123.js", "");
    expect(nada.seguiu).toBe(true);
    expect(nada.headers["cache-control"]).toContain("immutable");
    expect(nada.headers["content-encoding"]).toBeUndefined();

    const imagem = chamar("/assets/logo-abc123.png", "br");
    expect(imagem.seguiu).toBe(true);
    expect(imagem.headers["cache-control"]).toContain("immutable");
  });

  it("ASC-04 o resto segue intacto para o Vite", () => {
    for (const [url, metodo] of [["/index.html", "GET"], ["/findings", "GET"], ["/assets/nao-existe.js", "GET"], ["/assets/../segredo.txt", "GET"], ["/assets/%2e%2e%2fsegredo.txt", "GET"], ["/assets/index-abc123.js", "POST"]] as const) {
      const r = chamar(url, "br", metodo);
      expect(r.seguiu, url).toBe(true);
      expect(r.headers, url).toEqual({});
    }
  });

  it("ASC-05 HEAD devolve os cabeçalhos sem corpo", () => {
    const r = chamar("/assets/index-abc123.js", "br", "HEAD");
    expect(r.headers["content-encoding"]).toBe("br");
    expect(r.corpo!.length).toBe(0);
  });
});
