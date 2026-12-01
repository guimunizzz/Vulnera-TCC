/**
 * Claim de agendamentos DAST em MySQL isolado, sem iniciar runner nem scanner.
 * Confirma estado/auditoria persistidos e serialização entre claims concorrentes.
 */
import { prisma } from "../../src/database/prisma.database";
import { DastScanRepository } from "../../src/repositories/dast-scan.repository";

const repository = new DastScanRepository(prisma);
const users: string[] = [];
const schedules: string[] = [];
const scans: string[] = [];

async function criarFixture() {
  const user = await prisma.user.create({ data: { email: `dast-claim-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`, name: "DAST claim test", password: "fixture", role: "ADMIN" } });
  users.push(user.id);
  const schedule = await prisma.scanSchedule.create({ data: { createdById: user.id, targetUrl: "https://example.test/", mode: "SIMULATED", frequency: "DAILY", hour: 1, minute: 0 } });
  schedules.push(schedule.id);
  const scan = await prisma.dastScan.create({ data: { requestedById: user.id, scheduleId: schedule.id, trigger: "SCHEDULED", simulated: true, targetUrl: "https://example.test/" } });
  scans.push(scan.id);
  return { user, scan };
}

afterEach(async () => {
  await prisma.auditLog.deleteMany({ where: { entityType: "DastScan", entityId: { in: scans } } });
  await prisma.dastScan.deleteMany({ where: { id: { in: scans } } });
  await prisma.scanSchedule.deleteMany({ where: { id: { in: schedules } } });
  await prisma.user.deleteMany({ where: { id: { in: users } } });
  scans.length = 0; schedules.length = 0; users.length = 0;
});

describe("claim agendado no MySQL", () => {
  it("persiste falha sanitizada e auditoria quando o usuário foi desativado", async () => {
    const { user, scan } = await criarFixture();
    await prisma.user.update({ where: { id: user.id }, data: { deactivatedAt: new Date() } });
    expect(await repository.claimScheduledAuthorized(scan.id, scan)).toBe("denied");
    const persisted = await prisma.dastScan.findUniqueOrThrow({ where: { id: scan.id } });
    expect(persisted.status).toBe("FAILED");
    expect(persisted.errorMessage).toBe("O responsável ou o escopo do scan não está mais autorizado.");
    expect(await prisma.auditLog.count({ where: { entityType: "DastScan", entityId: scan.id, action: "STATUS_CHANGE" } })).toBe(1);
    expect(await repository.claimScheduledAuthorized(scan.id, scan)).toBe("ignored");
  });

  it("somente um claim concorrente toma o scan", async () => {
    const { scan } = await criarFixture();
    const results = await Promise.all([repository.claimScheduledAuthorized(scan.id, scan), repository.claimScheduledAuthorized(scan.id, scan)]);
    expect(results.sort()).toEqual(["claimed", "ignored"]);
    expect((await prisma.dastScan.findUniqueOrThrow({ where: { id: scan.id } })).status).toBe("RUNNING");
  });
});
