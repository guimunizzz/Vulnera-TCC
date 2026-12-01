/**
 * ingest-token.test.ts — ingestão pela CI com token por projeto (CODE-FUT-01),
 * ponta a ponta pela API (multipart real, banco real).
 *
 *   ING-01  ADMIN cria token: valor só na resposta (no-store); banco e trilha guardam só hash/prefixo
 *   ING-02  PENTESTER e CLIENT: 403 em criar, listar e revogar
 *   ING-03  token válido importa no projeto DO TOKEN; projectId do corpo é ignorado; lastUsedAt gravado
 *   ING-04  sem token, malformado, desconhecido, revogado, expirado, criador rebaixado → 401 INVALID_TOKEN
 *   ING-05  entradas inválidas na criação; revogar inexistente → 404; revogar é idempotente
 *   ING-06  limite por IP ANTES de validar o token (429)
 *
 * O app é montado com limites altos e conhecidos (como em rate-limit.test.ts),
 * para o resultado não depender da configuração de rate limit do ambiente.
 */

import request from "supertest";
import { createApp } from "../../src/app";
import { createRateLimitConfig, type TokenBucketPolicy } from "../../src/config/rate-limit.config";
import { UserRepository } from "../../src/repositories/user.repository";
import { RateLimitService, TenantRateLimitResolver } from "../../src/services/rate-limit.service";
import { TokenBucketStore } from "../../src/utils/token-bucket.util";
import { prisma } from "../../src/database/prisma.database";
import { cleanDatabase } from "../setup";
import { seedUser } from "../fixtures/users.fixture";
import { loginAs } from "../fixtures/auth.fixture";
import { seedPlan } from "../fixtures/plans.fixture";
import { seedCompany } from "../fixtures/companies.fixture";
import { seedApplication } from "../fixtures/applications.fixture";
import { seedProject, seedProjectMember } from "../fixtures/projects.fixture";

const PASSWORD = "senha12345";
const HIGH: TokenBucketPolicy = { ratePerSecond: 100, burst: 100 };
const servicos: RateLimitService[] = [];

function montarApp(ingestIp: TokenBucketPolicy = HIGH) {
  const clock = { now: 0 };
  const config = createRateLimitConfig({
    policies: {
      global: HIGH, tenant: HIGH, user: HIGH, write: HIGH, expensive: HIGH, report: HIGH, export: HIGH, dast: HIGH,
      "auth-login-ip": HIGH, "auth-login-account": HIGH, "auth-refresh": HIGH, "ingest-ip": ingestIp,
    },
  });
  const store = new TokenBucketStore({ ttlMs: config.storeTtlMs, maxKeys: config.storeMaxKeys, nowMs: () => clock.now });
  const resolver = new TenantRateLimitResolver(new UserRepository(prisma), config.tenantCacheTtlMs, config.tenantCacheMaxKeys, () => clock.now);
  const service = new RateLimitService(config, resolver, store);
  servicos.push(service);
  return createApp({ rateLimitService: service });
}

const app = montarApp();

function sarif(fp = "x"): Buffer {
  return Buffer.from(
    JSON.stringify({
      version: "2.1.0",
      runs: [
        {
          tool: { driver: { name: "Semgrep OSS", semanticVersion: "1.0.0", rules: [{ id: "sqli", shortDescription: { text: "SQLi" } }] } },
          results: [
            {
              ruleId: "sqli",
              level: "error",
              message: { text: "Achado" },
              locations: [{ physicalLocation: { artifactLocation: { uri: "a.js" }, region: { startLine: 1 } } }],
              fingerprints: { "matchBasedId/v1": fp },
            },
          ],
        },
      ],
    }),
  );
}

async function seedCenario() {
  const plan = await seedPlan({ name: "Plano CI", maxApplications: 10, maxProjects: 10, price: 0 });
  const companyA = await seedCompany({ name: "Empresa A", planId: plan.id });
  const companyB = await seedCompany({ name: "Empresa B", planId: plan.id });
  const appA = await seedApplication({ name: "App A", companyId: companyA.id });
  const appB = await seedApplication({ name: "App B", companyId: companyB.id });
  const projectA = await seedProject({ name: "Projeto A", applicationId: appA.id, companyId: companyA.id });
  const projectB = await seedProject({ name: "Projeto B", applicationId: appB.id, companyId: companyB.id });
  const admin = await seedUser({ name: "Admin", email: "admin@ci.local", password: PASSWORD, role: "ADMIN" });
  const pentester = await seedUser({ name: "Pentester", email: "pent@ci.local", password: PASSWORD, role: "PENTESTER" });
  const client = await seedUser({ name: "Cliente", email: "client@ci.local", password: PASSWORD, role: "CLIENT", companyId: companyA.id });
  await seedProjectMember(projectA.id, pentester.id);
  return {
    admin,
    projectA,
    projectB,
    adminToken: await loginAs(app, admin.email, PASSWORD),
    pentesterToken: await loginAs(app, pentester.email, PASSWORD),
    clientToken: await loginAs(app, client.email, PASSWORD),
  };
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

function criarToken(sessao: string, corpo: Record<string, unknown>) {
  return request(app).post("/api/code-imports/ingest-tokens").set(auth(sessao)).send(corpo);
}

function ingerir(token: string | null, file: Buffer | null, extra: Record<string, string> = {}, alvo = app) {
  let req = request(alvo).post("/api/code-imports/ingest");
  if (token !== null) req = req.set("Authorization", `Bearer ${token}`);
  for (const [k, v] of Object.entries(extra)) req = req.field(k, v);
  if (file) req = req.attach("file", file, { filename: "semgrep.sarif", contentType: "application/json" });
  return req;
}

beforeEach(async () => {
  await cleanDatabase();
});

afterAll(() => {
  for (const s of servicos) s.dispose();
});

describe("Ingestão pela CI — tokens", () => {
  it("ING-01 ADMIN cria token; o valor só aparece na resposta", async () => {
    const { adminToken, projectA } = await seedCenario();
    const res = await criarToken(adminToken, { projectId: projectA.id, name: "GitHub Actions", expiresInDays: 30 });

    expect(res.status).toBe(201);
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.body.token).toMatch(/^vit_[A-Za-z0-9_-]{43}$/);
    expect(res.body).toMatchObject({ projectId: projectA.id, projectName: "Projeto A", name: "GitHub Actions", state: "ACTIVE" });
    expect(res.body.tokenPrefix).toBe(res.body.token.slice(0, 12));

    const linha = await prisma.projectIngestToken.findUniqueOrThrow({ where: { id: res.body.id } });
    expect(linha.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(linha)).not.toContain(res.body.token);
    expect(linha.companyId).toBe(projectA.companyId);

    const lista = await request(app).get("/api/code-imports/ingest-tokens").set(auth(adminToken));
    expect(lista.status).toBe(200);
    expect(lista.body).toHaveLength(1);
    expect(lista.body[0].token).toBeUndefined();

    const trilha = await prisma.auditLog.findMany({ where: { entityType: "ProjectIngestToken" } });
    expect(trilha).toHaveLength(1);
    expect(trilha[0].diffJson).not.toContain(res.body.token);
    expect(trilha[0].diffJson).not.toContain(linha.tokenHash);
  });

  it("ING-02 PENTESTER e CLIENT não criam, não listam e não revogam", async () => {
    const { adminToken, pentesterToken, clientToken, projectA } = await seedCenario();
    const criado = await criarToken(adminToken, { projectId: projectA.id, name: "CI" });

    for (const sessao of [pentesterToken, clientToken]) {
      expect((await criarToken(sessao, { projectId: projectA.id, name: "CI" })).status).toBe(403);
      expect((await request(app).get("/api/code-imports/ingest-tokens").set(auth(sessao))).status).toBe(403);
      expect((await request(app).post(`/api/code-imports/ingest-tokens/${criado.body.id}/revoke`).set(auth(sessao))).status).toBe(403);
    }
    expect(await prisma.projectIngestToken.count()).toBe(1);
    expect((await prisma.projectIngestToken.findUniqueOrThrow({ where: { id: criado.body.id } })).revokedAt).toBeNull();
  });

  it("ING-03 token válido importa no projeto do token, ignorando o projectId do corpo", async () => {
    const { adminToken, admin, projectA, projectB } = await seedCenario();
    const { token, id } = (await criarToken(adminToken, { projectId: projectA.id, name: "CI" })).body;

    const res = await ingerir(token, sarif(), { projectId: projectB.id });
    expect(res.status).toBe(201);
    expect(res.body.projectId).toBe(projectA.id);

    const importacoes = await prisma.codeScanImport.findMany();
    expect(importacoes).toHaveLength(1);
    expect(importacoes[0]).toMatchObject({ projectId: projectA.id, companyId: projectA.companyId, uploadedById: admin.id });
    expect((await prisma.projectIngestToken.findUniqueOrThrow({ where: { id } })).lastUsedAt).not.toBeNull();

    // Sem arquivo: o mesmo erro da importação manual.
    expect((await ingerir(token, null)).body).toEqual({ error: "MISSING_FILE" });
  });

  it("ING-04 toda falha de autenticação devolve o mesmo 401", async () => {
    const { adminToken, admin, projectA } = await seedCenario();
    const ativo = (await criarToken(adminToken, { projectId: projectA.id, name: "Ativo" })).body;
    const revogado = (await criarToken(adminToken, { projectId: projectA.id, name: "Revogado" })).body;
    const expirado = (await criarToken(adminToken, { projectId: projectA.id, name: "Expirado" })).body;
    await request(app).post(`/api/code-imports/ingest-tokens/${revogado.id}/revoke`).set(auth(adminToken));
    await prisma.projectIngestToken.update({ where: { id: expirado.id }, data: { expiresAt: new Date(Date.now() - 1000) } });

    const tentativas = [
      ingerir(null, sarif()),
      ingerir("sem-prefixo", sarif()),
      ingerir(`vit_${"a".repeat(43)}`, sarif()),
      ingerir(revogado.token, sarif()),
      ingerir(expirado.token, sarif()),
      // Um JWT de sessão também não serve aqui.
      ingerir(adminToken, sarif()),
    ];
    for (const r of await Promise.all(tentativas)) {
      expect(r.status).toBe(401);
      expect(r.body).toEqual({ error: "INVALID_TOKEN" });
    }

    // Criador deixou de ser ADMIN: o token para de valer na hora.
    expect((await ingerir(ativo.token, sarif())).status).toBe(201);
    await prisma.user.update({ where: { id: admin.id }, data: { role: "PENTESTER" } });
    expect((await ingerir(ativo.token, sarif("y"))).status).toBe(401);
    expect(await prisma.codeScanImport.count()).toBe(1);
  });

  it("recusa o token de um criador desativado sem registrar ingestão ou uso", async () => {
    const { admin, adminToken, projectA } = await seedCenario();
    const resposta = await criarToken(adminToken, { projectId: projectA.id, name: "Fixture CI" });
    expect(resposta.status).toBe(201);
    await prisma.user.update({ where: { id: admin.id }, data: { deactivatedAt: new Date() } });

    const tentativa = await ingerir(resposta.body.token, sarif("inativo"));
    expect(tentativa.status).toBe(401);
    expect(tentativa.body).toEqual({ error: "INVALID_TOKEN" });
    expect(await prisma.codeScanImport.count()).toBe(0);
    expect((await prisma.projectIngestToken.findUniqueOrThrow({ where: { id: resposta.body.id } })).lastUsedAt).toBeNull();
  });

  it("ING-05 validação da criação e revogação idempotente", async () => {
    const { adminToken, projectA } = await seedCenario();
    expect((await criarToken(adminToken, { name: "CI" })).body).toEqual({ error: "MISSING_PROJECT_ID" });
    expect((await criarToken(adminToken, { projectId: projectA.id, name: "  " })).body).toEqual({ error: "MISSING_NAME" });
    expect((await criarToken(adminToken, { projectId: projectA.id, name: "x".repeat(101) })).body).toEqual({ error: "INVALID_NAME" });
    for (const dias of [0, 366, 1.5, "30"]) {
      expect((await criarToken(adminToken, { projectId: projectA.id, name: "CI", expiresInDays: dias })).body).toEqual({ error: "INVALID_EXPIRES_IN_DAYS" });
    }
    expect((await criarToken(adminToken, { projectId: "nao-existe", name: "CI" })).status).toBe(404);

    const criado = await criarToken(adminToken, { projectId: projectA.id, name: "CI" });
    const diasValidos = (new Date(criado.body.expiresAt).getTime() - Date.now()) / 86_400_000;
    expect(diasValidos).toBeGreaterThan(89);
    expect(diasValidos).toBeLessThanOrEqual(90);

    const revogar = () => request(app).post(`/api/code-imports/ingest-tokens/${criado.body.id}/revoke`).set(auth(adminToken));
    const r1 = await revogar();
    const r2 = await revogar();
    expect(r1.body.state).toBe("REVOKED");
    expect(r2.body.revokedAt).toBe(r1.body.revokedAt);
    expect(await prisma.auditLog.count({ where: { entityType: "ProjectIngestToken", action: "REVOKE" } })).toBe(1);
    expect((await request(app).post("/api/code-imports/ingest-tokens/nao-existe/revoke").set(auth(adminToken))).status).toBe(404);
  });

  it("ING-06 limite por IP vale antes de validar o token", async () => {
    const limitado = montarApp({ ratePerSecond: 0.001, burst: 2 });
    const r1 = await ingerir(`vit_${"a".repeat(43)}`, null, {}, limitado);
    const r2 = await ingerir(`vit_${"b".repeat(43)}`, null, {}, limitado);
    const r3 = await ingerir(`vit_${"c".repeat(43)}`, null, {}, limitado);
    expect([r1.status, r2.status]).toEqual([401, 401]);
    expect(r3.status).toBe(429);
    expect(r3.headers["retry-after"]).toBeDefined();
  });
});
