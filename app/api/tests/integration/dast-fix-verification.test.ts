/**
 * dast-fix-verification.test.ts — rescan DAST de verificação (F5, mesma regra
 * do FILA-FUT-01), com banco real. Os scans são gravados direto (o runner do
 * ZAP não roda na suíte); a regra é chamada como o gancho do scan concluído.
 *
 *   DAST-VER-01  scan REAL novo do mesmo alvo sem o achado → verificada (+ audit + aviso); quem rodou não é avisado
 *   DAST-VER-02  o achado volta num scan seguinte → a marca sai
 *   DAST-VER-03  scan SIMULADO nunca verifica
 *   DAST-VER-04  outro alvo ou outra empresa com o mesmo alvo: nada muda (SEC4)
 *   DAST-VER-05  corrigida depois de o scan começar: o scan não prova a correção
 *   DAST-VER-06  reabrir (FIXED → IN_PROGRESS) limpa a marca e a origem DAST
 */

import request from "supertest";
import { app } from "../../src/app";
import { cleanDatabase } from "../setup";
import { prisma } from "../../src/database/prisma.database";
import { seedUser } from "../fixtures/users.fixture";
import { loginAs } from "../fixtures/auth.fixture";
import { seedPlan } from "../fixtures/plans.fixture";
import { seedCompany } from "../fixtures/companies.fixture";
import { seedApplication } from "../fixtures/applications.fixture";
import { seedProject, seedProjectMember } from "../fixtures/projects.fixture";
import { seedVulnerability } from "../fixtures/vulnerabilities.fixture";
import { makeDastFixVerificationService } from "../../src/factories/dast-scan.factory";

const ALVO = "http://juice-shop.local:3000/";
const FP = "a".repeat(64);
const SENHA = "senha12345";
const T0 = new Date("2026-11-20T10:00:00.000Z"); // scan de origem
const T_FIXED = new Date("2026-11-21T10:00:00.000Z"); // → FIXED
const T1 = new Date("2026-11-22T10:00:00.000Z"); // rescan

async function scan(opcoes: { companyId: string; requestedById: string; quando: Date; simulated?: boolean; alvo?: string; achados?: string[]; applicationId?: string }) {
  // Scans reais com empresa vêm de uma aplicação (ADR-056); por padrão, a primeira da empresa.
  const applicationId = opcoes.applicationId ?? (await prisma.application.findFirst({ where: { companyId: opcoes.companyId } }))?.id ?? null;
  const s = await prisma.dastScan.create({
    data: {
      applicationId,
      targetUrl: opcoes.alvo ?? ALVO,
      requestedById: opcoes.requestedById,
      status: "COMPLETED",
      simulated: opcoes.simulated ?? false,
      companyId: opcoes.companyId,
      createdAt: opcoes.quando,
      startedAt: opcoes.quando,
      finishedAt: new Date(opcoes.quando.getTime() + 60_000),
    },
  });
  for (const fp of opcoes.achados ?? []) {
    await prisma.dastFinding.create({
      data: { scanId: s.id, fingerprint: fp, pluginId: "40018", title: "SQL Injection", risk: "HIGH", confidence: "Medium", url: `${ALVO}rest/products/search?q=1`, normalizedUrl: `${ALVO}rest/products/search` },
    });
  }
  return s;
}

async function cenario() {
  const plano = await seedPlan({ name: "Plano DV" });
  const empresa = await seedCompany({ name: "Empresa DV", planId: plano.id });
  const outra = await seedCompany({ name: "Outra DV", planId: plano.id });
  const appA = await seedApplication({ name: "Juice", companyId: empresa.id });
  const projeto = await seedProject({ name: "Projeto DV", applicationId: appA.id, companyId: empresa.id, status: "IN_PROGRESS" });
  const pentester = await seedUser({ name: "Pentester", email: "pen@dv.test", password: SENHA, role: "PENTESTER" });
  const admin = await seedUser({ name: "Admin", email: "admin@dv.test", password: SENHA, role: "ADMIN" });
  const cliente = await seedUser({ name: "Cliente", email: "cli@dv.test", password: SENHA, role: "CLIENT", companyId: empresa.id, companyRole: "OWNER" });
  await seedProjectMember(projeto.id, pentester.id);

  const origem = await scan({ companyId: empresa.id, requestedById: pentester.id, quando: T0, achados: [FP] });
  const finding = await prisma.dastFinding.findFirstOrThrow({ where: { scanId: origem.id } });
  const v = await seedVulnerability({
    projectId: projeto.id, applicationId: appA.id, companyId: empresa.id, createdBy: pentester.id,
    title: "SQL Injection na busca", status: "FIXED", sourceType: "DAST_IMPORT",
  });
  await prisma.vulnerability.update({ where: { id: v.id }, data: { sourceDastFindingId: finding.id } });
  await prisma.auditLog.create({
    data: { actorId: pentester.id, companyId: empresa.id, entityType: "Vulnerability", entityId: v.id, action: "STATUS_CHANGE", diffJson: JSON.stringify({ from: "IN_PROGRESS", to: "FIXED" }), createdAt: T_FIXED },
  });
  return { empresa, outra, projeto, pentester, admin, cliente, v };
}

const marca = (id: string) => prisma.vulnerability.findUniqueOrThrow({ where: { id }, select: { fixVerifiedAt: true, fixVerifiedByDastScanId: true, fixVerifiedByImportId: true, status: true } });

describe("Rescan DAST de verificação (F5)", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  it("DAST-VER-01/02 sem o achado verifica; quando volta, a marca sai", async () => {
    const c = await cenario();
    const rescan = await scan({ companyId: c.empresa.id, requestedById: c.pentester.id, quando: T1, achados: ["b".repeat(64)] });

    expect(await makeDastFixVerificationService().verificar(rescan.id)).toEqual({ verificadas: 1, desfeitas: 0 });
    expect(await marca(c.v.id)).toMatchObject({ status: "FIXED", fixVerifiedByDastScanId: rescan.id, fixVerifiedByImportId: null });
    expect((await marca(c.v.id)).fixVerifiedAt).not.toBeNull();
    expect(await prisma.auditLog.count({ where: { entityId: c.v.id, action: "FIX_VERIFIED" } })).toBe(1);
    const avisados = (await prisma.notification.findMany({ where: { category: "FIX_VERIFIED" }, select: { userId: true } })).map((n) => n.userId).sort();
    expect(avisados).toEqual([c.admin.id, c.cliente.id].sort()); // o pentester rodou o scan

    // O DTO mostra a origem da prova.
    const token = await loginAs(app, c.admin.email, SENHA);
    const dto = await request(app).get(`/api/vulnerabilities/${c.v.id}`).set("Authorization", `Bearer ${token}`);
    expect(dto.body.fixVerification).toMatchObject({ importId: null, dastScanId: rescan.id });

    const volta = await scan({ companyId: c.empresa.id, requestedById: c.pentester.id, quando: new Date(T1.getTime() + 86_400_000), achados: [FP] });
    expect(await makeDastFixVerificationService().verificar(volta.id)).toEqual({ verificadas: 0, desfeitas: 1 });
    expect(await marca(c.v.id)).toMatchObject({ fixVerifiedAt: null, fixVerifiedByDastScanId: null, status: "FIXED" });
    expect(await prisma.auditLog.count({ where: { entityId: c.v.id, action: "FIX_UNVERIFIED" } })).toBe(1);
  });

  it("DAST-VER-03 scan simulado nunca verifica", async () => {
    const c = await cenario();
    const simulado = await scan({ companyId: c.empresa.id, requestedById: c.pentester.id, quando: T1, simulated: true });
    expect(await makeDastFixVerificationService().verificar(simulado.id)).toEqual({ verificadas: 0, desfeitas: 0 });
    expect((await marca(c.v.id)).fixVerifiedAt).toBeNull();
  });

  it("DAST-VER-04 outro alvo ou outra empresa no mesmo alvo não mexe", async () => {
    const c = await cenario();
    const outroAlvo = await scan({ companyId: c.empresa.id, requestedById: c.pentester.id, quando: T1, alvo: "http://outro.local/" });
    const outraEmpresa = await scan({ companyId: c.outra.id, requestedById: c.pentester.id, quando: T1 });
    expect(await makeDastFixVerificationService().verificar(outroAlvo.id)).toEqual({ verificadas: 0, desfeitas: 0 });
    expect(await makeDastFixVerificationService().verificar(outraEmpresa.id)).toEqual({ verificadas: 0, desfeitas: 0 });
    expect((await marca(c.v.id)).fixVerifiedAt).toBeNull();
  });

  it("DAST-VER-05 corrigida depois de o scan começar não conta", async () => {
    const c = await cenario();
    const cedo = await scan({ companyId: c.empresa.id, requestedById: c.pentester.id, quando: new Date(T_FIXED.getTime() - 3_600_000) });
    expect(await makeDastFixVerificationService().verificar(cedo.id)).toEqual({ verificadas: 0, desfeitas: 0 });
    expect((await marca(c.v.id)).fixVerifiedAt).toBeNull();
  });

  it("DAST-VER-06 reabrir limpa a marca", async () => {
    const c = await cenario();
    const rescan = await scan({ companyId: c.empresa.id, requestedById: c.pentester.id, quando: T1 });
    await makeDastFixVerificationService().verificar(rescan.id);
    const token = await loginAs(app, c.admin.email, SENHA);
    const r = await request(app).post(`/api/vulnerabilities/${c.v.id}/transition`).set("Authorization", `Bearer ${token}`).send({ toStatus: "IN_PROGRESS", reason: "Ainda reproduz em produção." });
    expect(r.status).toBe(200);
    expect(await marca(c.v.id)).toMatchObject({ status: "IN_PROGRESS", fixVerifiedAt: null, fixVerifiedByDastScanId: null });
  });

  it("AUD-DAST-01 rescan de outra aplicação da mesma empresa não verifica o finding", async () => {
    const c = await cenario();
    const outraApp = await seedApplication({ name: "Outra app", companyId: c.empresa.id });
    const rescan = await scan({ companyId: c.empresa.id, requestedById: c.pentester.id, quando: T1, achados: [], applicationId: outraApp.id });
    expect(await makeDastFixVerificationService().verificar(rescan.id)).toEqual({ verificadas: 0, desfeitas: 0 });
    expect((await marca(c.v.id)).fixVerifiedAt).toBeNull();
  });
});
