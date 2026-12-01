/**
 * Regressões da auditoria de segurança de 2026-12-01: token de push preso a uma
 * conta e playbook de ADMIN editável por PENTESTER sem empresa.
 */
import request from "supertest";
import { app } from "../../src/app";
import { prisma } from "../../src/database/prisma.database";
import { signAccessToken } from "../../src/utils/jwt.util";
import { seedUser } from "../fixtures/users.fixture";
import { cleanDatabase } from "../setup";

const TOKEN = "ExponentPushToken[aparelho-compartilhado]";

beforeEach(async () => { await cleanDatabase(); });

describe("Auditoria — correções", () => {
  it("AUD-PUSH-01 logout desvincula o push e o aparelho passa a ser só da nova conta", async () => {
    const a = await seedUser({ name: "A", email: "a@push.local", password: "senha12345", role: "CLIENT" });
    const b = await seedUser({ name: "B", email: "b@push.local", password: "senha12345", role: "CLIENT" });
    const loginA = await request(app).post("/api/auth/login").send({ email: "a@push.local", password: "senha12345" });
    expect((await request(app).post("/api/notifications/register-push").set("Authorization", `Bearer ${loginA.body.accessToken}`).send({ expoPushToken: TOKEN })).status).toBe(204);
    expect((await request(app).post("/api/auth/logout").send({ refreshToken: loginA.body.refreshToken })).status).toBe(204);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: a.id } })).expoPushToken).toBeNull();

    // Mesmo sem logout, registrar o aparelho em B tira o token de A.
    await prisma.user.update({ where: { id: a.id }, data: { expoPushToken: TOKEN } });
    const loginB = await request(app).post("/api/auth/login").send({ email: "b@push.local", password: "senha12345" });
    expect((await request(app).post("/api/notifications/register-push").set("Authorization", `Bearer ${loginB.body.accessToken}`).send({ expoPushToken: TOKEN })).status).toBe(204);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: a.id } })).expoPushToken).toBeNull();
    expect((await prisma.user.findUniqueOrThrow({ where: { id: b.id } })).expoPushToken).toBe(TOKEN);
  });

  it("AUD-PB-01 PENTESTER sem empresa não edita nem apaga playbook do ADMIN", async () => {
    const admin = await seedUser({ name: "Admin", email: "admin@pb.local", password: "senha12345", role: "ADMIN" });
    const pentester = await seedUser({ name: "Pen", email: "pen@pb.local", password: "senha12345", role: "PENTESTER" });
    const auth = (id: string, role: "ADMIN" | "PENTESTER") => `Bearer ${signAccessToken({ userId: id, role })}`;
    const criado = await request(app).post("/api/playbooks").set("Authorization", auth(admin.id, "ADMIN"))
      .send({ title: "Só do ADMIN", owaspCategory: "A01", summary: "Resumo", remediation: "CONTEUDO-ADMIN" });
    expect(criado.status).toBe(201);
    const url = `/api/playbooks/${criado.body.id}`;
    expect((await request(app).put(url).set("Authorization", auth(pentester.id, "PENTESTER")).send({})).status).toBe(403);
    expect((await request(app).delete(url).set("Authorization", auth(pentester.id, "PENTESTER"))).status).toBe(403);
    expect(await prisma.remediationPlaybook.findUnique({ where: { id: criado.body.id } })).not.toBeNull();
  });
});
