/**
 * email-digest.test.ts — resumo por e-mail opt-in (TI-FUT-02 + FILA-FUT-02).
 *
 *   DIG-01  preferência começa desligada; PUT liga só para o próprio usuário
 *   DIG-02  corpo inválido → 400 INVALID_ENABLED; sem sessão → 401
 *   DIG-03  um e-mail por pessoa que ativou, com todos os avisos dela; quem não ativou não recebe
 *   DIG-04  SMTP falhando ou não configurado não lança (o job segue)
 *   DIG-05  monitor de SLA real: quem ativou recebe um e-mail; os outros só o sino
 *   DIG-06  título com HTML sai escapado e link externo não vira link
 *
 * O transporte é um sender falso em memória (mock deliberado de teste): o envio
 * real pelo SMTP é validado contra o MailHog da stack.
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
import { seedProject } from "../fixtures/projects.fixture";
import { seedVulnerability } from "../fixtures/vulnerabilities.fixture";
import { EmailDigestRepository } from "../../src/repositories/email-digest.repository";
import { EmailDigestService, type TransporteDoResumo } from "../../src/services/email-digest.service";
import { SlaMonitorRepository } from "../../src/repositories/sla-monitor.repository";
import { NotificationRepository } from "../../src/repositories/notification.repository";
import { SlaMonitorService } from "../../src/services/sla-monitor.service";
import type { EmailMessage } from "../../src/models/email.model";
import { DIA_MS } from "../../src/utils/sla.util";

const SENHA = "Senha@123456";
const BASE = "http://localhost:8086";

function senderFalso(falhar = false) {
  const enviados: EmailMessage[] = [];
  return {
    enviados,
    transporte: (): TransporteDoResumo => ({
      publicWebUrl: BASE,
      sender: {
        send: async (m: EmailMessage) => {
          if (falhar) throw new Error("EMAIL_DELIVERY_FAILED");
          enviados.push(m);
        },
      },
    }),
  };
}

describe("Resumo por e-mail (TI-FUT-02 / FILA-FUT-02)", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  it("DIG-01 — começa desligado; PUT liga só para o próprio usuário", async () => {
    const a = await seedUser({ name: "Ana", email: "ana@dig.test", password: SENHA, role: "CLIENT" });
    const b = await seedUser({ name: "Beto", email: "beto@dig.test", password: SENHA, role: "PENTESTER" });
    const token = await loginAs(app, a.email, SENHA);

    const antes = await request(app).get("/api/notifications/email-digest").set("Authorization", `Bearer ${token}`);
    expect(antes.status).toBe(200);
    expect(antes.body).toEqual({ enabled: false });

    const liga = await request(app).put("/api/notifications/email-digest").set("Authorization", `Bearer ${token}`).send({ enabled: true });
    expect(liga.status).toBe(200);
    expect(liga.body).toEqual({ enabled: true });

    const depois = await request(app).get("/api/notifications/email-digest").set("Authorization", `Bearer ${token}`);
    expect(depois.body).toEqual({ enabled: true });
    const linhaB = await prisma.user.findUnique({ where: { id: b.id }, select: { emailDigestEnabled: true } });
    expect(linhaB?.emailDigestEnabled).toBe(false);
  });

  it("DIG-02 — corpo inválido dá 400; sem sessão dá 401", async () => {
    const a = await seedUser({ name: "Ana", email: "ana2@dig.test", password: SENHA, role: "ADMIN" });
    const token = await loginAs(app, a.email, SENHA);

    for (const corpo of [{}, { enabled: "true" }, { enabled: 1 }]) {
      const r = await request(app).put("/api/notifications/email-digest").set("Authorization", `Bearer ${token}`).send(corpo);
      expect(r.status).toBe(400);
      expect(r.body.error).toBe("INVALID_ENABLED");
    }
    expect((await request(app).get("/api/notifications/email-digest")).status).toBe(401);
    expect((await request(app).put("/api/notifications/email-digest").send({ enabled: true })).status).toBe(401);
  });

  it("DIG-03 — um e-mail por pessoa que ativou, com todos os avisos dela", async () => {
    const a = await seedUser({ name: "Ana", email: "ana3@dig.test", password: SENHA, role: "ADMIN" });
    const b = await seedUser({ name: "Beto", email: "beto3@dig.test", password: SENHA, role: "ADMIN" });
    await prisma.user.update({ where: { id: a.id }, data: { emailDigestEnabled: true } });
    const falso = senderFalso();
    const service = new EmailDigestService(new EmailDigestRepository(prisma), falso.transporte);

    const r = await service.enviarResumo("SLA", [
      { userId: a.id, category: "SLA_DUE_SOON", title: "Vence em breve: XSS", message: "Vence em 2 dias.", link: "/findings/v1" },
      { userId: b.id, category: "SLA_DUE_SOON", title: "Vence em breve: XSS", message: "Vence em 2 dias.", link: "/findings/v1" },
      { userId: a.id, category: "SLA_OVERDUE", title: "SLA vencido: SQLi", message: "Venceu ontem.", link: "/findings/v2" },
    ]);

    expect(r).toEqual({ enviados: 1, falhas: 0 });
    expect(falso.enviados).toHaveLength(1);
    const [email] = falso.enviados;
    expect(email.to).toBe("ana3@dig.test");
    expect(email.subject).toContain("2 avisos");
    expect(email.text).toContain("Vence em breve: XSS");
    expect(email.text).toContain("SLA vencido: SQLi");
    expect(email.text).toContain(`${BASE}/findings/v2`);
  });

  it("ignora um destinatário desativado após a seleção dos avisos", async () => {
    const usuario = await seedUser({ name: "Destinatário QA", email: "inactive@dig.test", password: SENHA, role: "ADMIN" });
    await prisma.user.update({ where: { id: usuario.id }, data: { emailDigestEnabled: true, deactivatedAt: new Date() } });
    const falso = senderFalso();
    const service = new EmailDigestService(new EmailDigestRepository(prisma), falso.transporte);

    await expect(service.enviarResumo("SLA", [
      { userId: usuario.id, category: "SLA_DUE_SOON", title: "Aviso QA", message: "Aviso pendente", link: null },
    ])).resolves.toEqual({ enviados: 0, falhas: 0 });
    expect(falso.enviados).toHaveLength(0);
  });

  it("DIG-04 — SMTP falhando ou ausente não lança", async () => {
    const a = await seedUser({ name: "Ana", email: "ana4@dig.test", password: SENHA, role: "ADMIN", });
    await prisma.user.update({ where: { id: a.id }, data: { emailDigestEnabled: true } });
    const aviso = [{ userId: a.id, category: "SLA_DUE_SOON", title: "t", message: "m", link: null }];
    const erro = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const alerta = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const falhando = new EmailDigestService(new EmailDigestRepository(prisma), senderFalso(true).transporte);
      await expect(falhando.enviarResumo("THREAT_INTEL", aviso)).resolves.toEqual({ enviados: 0, falhas: 1 });

      const semSmtp = new EmailDigestService(new EmailDigestRepository(prisma), () => null);
      await expect(semSmtp.enviarResumo("THREAT_INTEL", aviso)).resolves.toEqual({ enviados: 0, falhas: 0 });
    } finally {
      erro.mockRestore();
      alerta.mockRestore();
    }
  });

  it("DIG-05 — monitor de SLA real: quem ativou recebe um e-mail, os outros só o sino", async () => {
    const agora = new Date("2026-11-19T11:00:00.000Z");
    const plano = await seedPlan({ name: "Plano DIG" });
    const empresa = await seedCompany({ name: "Empresa DIG", planId: plano.id });
    const appA = await seedApplication({ name: "App DIG", companyId: empresa.id });
    const projeto = await seedProject({ name: "Projeto DIG", applicationId: appA.id, companyId: empresa.id, status: "IN_PROGRESS" });
    const admin = await seedUser({ name: "Admin", email: "admin@dig.test", password: SENHA, role: "ADMIN" });
    const cliente = await seedUser({ name: "Cliente", email: "cliente@dig.test", password: SENHA, role: "CLIENT", companyId: empresa.id, companyRole: "OWNER" });
    await prisma.user.update({ where: { id: cliente.id }, data: { emailDigestEnabled: true } });
    const v = await seedVulnerability({
      projectId: projeto.id, applicationId: appA.id, companyId: empresa.id, createdBy: admin.id,
      title: "SQL Injection em /login", status: "OPEN", severityCalculated: "HIGH",
    });
    const prazo = new Date(agora.getTime() + 2 * DIA_MS);
    await prisma.vulnerability.update({ where: { id: v.id }, data: { slaDueAt: prazo, slaStartedAt: new Date(prazo.getTime() - 30 * DIA_MS) } });

    const falso = senderFalso();
    const monitor = new SlaMonitorService(
      new SlaMonitorRepository(prisma),
      new NotificationRepository(prisma),
      () => agora,
      new EmailDigestService(new EmailDigestRepository(prisma), falso.transporte),
    );
    const resumo = await monitor.executar();

    expect(resumo.individuais).toBe(2); // ADMIN e CLIENT no sino
    expect(falso.enviados.map((e) => e.to)).toEqual(["cliente@dig.test"]);
    expect(falso.enviados[0].text).toContain(`${BASE}/findings/${v.id}`);
  });

  it("DIG-06 — título com HTML sai escapado e link externo não vira link", async () => {
    const a = await seedUser({ name: "Ana <b>", email: "ana6@dig.test", password: SENHA, role: "ADMIN" });
    await prisma.user.update({ where: { id: a.id }, data: { emailDigestEnabled: true } });
    const falso = senderFalso();
    await new EmailDigestService(new EmailDigestRepository(prisma), falso.transporte).enviarResumo("THREAT_INTEL", [
      { userId: a.id, category: "THREAT_INTEL", title: "<script>alert(1)</script>", message: "x & y", link: "https://evil.example/x" },
      { userId: a.id, category: "THREAT_INTEL", title: "protocolo relativo", message: "m", link: "//evil.example/x" },
    ]);
    const { html, text } = falso.enviados[0];
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("Ana &lt;b&gt;");
    expect(html).toContain("x &amp; y");
    expect(html).not.toContain("evil.example");
    expect(text).not.toContain("evil.example");
  });
});
