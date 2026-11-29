/**
 * desempenho.test.ts — ganhos rápidos de 28/11 (medição em docs/RATE_LIMITING.md).
 *
 *   PERF-01  lista JSON acima de 1 KB sai em gzip quando o cliente aceita; o corpo é o mesmo
 *   PERF-02  resposta pequena (abaixo do limiar) e cliente sem gzip saem sem compressão
 *   PERF-03  padrões do rate limit sem variável de ambiente: usuário 5/s (rajada 40),
 *            empresa 10/s (60), instância 30/s (120), lista de findings 60/min (15);
 *            os baldes estreitos (escrita, DAST, consulta cara) não mudam
 */

import request from "supertest";
import { app } from "../../src/app";
import { cleanDatabase } from "../setup";
import { seedUser } from "../fixtures/users.fixture";
import { loginAs } from "../fixtures/auth.fixture";
import { loadRateLimitConfig } from "../../src/config/rate-limit.config";

const SENHA = "senha12345";

describe("Desempenho — compressão e limites padrão", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  it("PERF-01/02 comprime listas grandes e só elas", async () => {
    const admin = await seedUser({ name: "Admin", email: "admin@perf.test", password: SENHA, role: "ADMIN" });
    for (let i = 0; i < 25; i++) await seedUser({ name: `Pessoa ${i} com um nome comprido o bastante`, email: `p${i}@perf.test`, password: SENHA, role: "PENTESTER" });
    const token = await loginAs(app, admin.email, SENHA);

    const comGzip = await request(app).get("/api/users").set("Authorization", `Bearer ${token}`).set("Accept-Encoding", "gzip");
    expect(comGzip.status).toBe(200);
    expect(comGzip.headers["content-encoding"]).toBe("gzip");
    const semGzip = await request(app).get("/api/users").set("Authorization", `Bearer ${token}`).set("Accept-Encoding", "identity");
    expect(semGzip.headers["content-encoding"]).toBeUndefined();
    expect(comGzip.body).toEqual(semGzip.body); // supertest descomprime: mesmo conteúdo

    const pequena = await request(app).get("/api/notifications/unread-count").set("Authorization", `Bearer ${token}`).set("Accept-Encoding", "gzip");
    expect(pequena.status).toBe(200);
    expect(pequena.headers["content-encoding"]).toBeUndefined();
  });

  it("PERF-03 padrões do rate limit sem variável de ambiente", () => {
    const chaves = ["RATE_LIMIT_GLOBAL_RPS", "RATE_LIMIT_GLOBAL_BURST", "RATE_LIMIT_TENANT_RPS", "RATE_LIMIT_TENANT_BURST", "RATE_LIMIT_USER_RPS", "RATE_LIMIT_USER_BURST", "RATE_LIMIT_WRITE_PER_MINUTE", "RATE_LIMIT_DAST_PER_MINUTE", "RATE_LIMIT_LIST_PER_MINUTE", "RATE_LIMIT_EXPENSIVE_PER_MINUTE"];
    const guardado = Object.fromEntries(chaves.map((k) => [k, process.env[k]]));
    try {
      for (const k of chaves) delete process.env[k];
      const { policies } = loadRateLimitConfig();
      expect(policies.user).toEqual({ ratePerSecond: 5, burst: 40 });
      expect(policies.tenant).toEqual({ ratePerSecond: 10, burst: 60 });
      expect(policies.global).toEqual({ ratePerSecond: 30, burst: 120 });
      // Os baldes de escrita e de DAST continuam estreitos.
      expect(policies.write).toEqual({ ratePerSecond: 30 / 60, burst: 5 });
      expect(policies.dast).toEqual({ ratePerSecond: 2 / 60, burst: 2 });
      expect(policies.list).toEqual({ ratePerSecond: 60 / 60, burst: 15 });
      expect(policies.expensive).toEqual({ ratePerSecond: 10 / 60, burst: 3 });
    } finally {
      for (const [k, v] of Object.entries(guardado)) if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  });
});
