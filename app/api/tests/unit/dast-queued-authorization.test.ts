/**
 * Revalidação transacional de DAST agendado: fixtures sem banco ou runner.
 * Exercita negativas, estado persistido e idempotência do claim consumido pelo worker.
 */
import { DastScanRepository } from "../../src/repositories/dast-scan.repository";
import { DastScanService } from "../../src/services/dast-scan.service";
import * as runner from "../../src/services/zap-runner.service";
import { Prisma } from "@prisma/client";
import { DastWatchdog } from "../../src/services/dast-watchdog.service";

function fixture() {
  const scan: any = { id: "s", status: "QUEUED", trigger: "SCHEDULED", scheduleId: "a", requestedById: "u", companyId: "c", applicationId: "app", projectId: "p", targetUrl: "https://example.test/", simulated: true };
  const user: any = { id: "u", role: "PENTESTER", deactivatedAt: null };
  const schedule: any = { id: "a", enabled: true, createdById: "u", companyId: "c", applicationId: "app", projectId: "p", mode: "SIMULATED" };
  const app: any = { id: "app", isActive: true, companyId: "c", url: "https://example.test/", dastAuthorizedAt: new Date("2025-01-01"), dastAuthorizedUntil: new Date("2099-01-01"), dastAuthorizedHost: "example.test" };
  const project: any = { id: "p", applicationId: "app", companyId: "c" };
  const state: any = { scan, user, schedule, app, project, member: { id: "m" } };
  const tx: any = {
    $queryRaw: jest.fn().mockResolvedValue([]),
    dastScan: { findUnique: jest.fn(async () => state.scan), update: jest.fn(async ({ data }: any) => Object.assign(state.scan, data)) },
    user: { findUnique: jest.fn(async () => state.user) }, scanSchedule: { findUnique: jest.fn(async () => state.schedule) },
    application: { findUnique: jest.fn(async () => state.app) }, project: { findUnique: jest.fn(async () => state.project) },
    projectMember: { findUnique: jest.fn(async () => state.member) }, auditLog: { create: jest.fn() },
  };
  const prisma: any = { $transaction: jest.fn(async (fn: any) => fn(tx)) };
  return { state, tx, repository: new DastScanRepository(prisma) };
}

describe("claim de DAST agendado", () => {
  it("toma uma vez e ignora retry", async () => {
    const { state, repository, tx } = fixture();
    const expected = { ...state.scan };
    expect(await repository.claimScheduledAuthorized("s", expected)).toBe("claimed");
    expect(state.scan.status).toBe("RUNNING");
    expect(await repository.claimScheduledAuthorized("s", expected)).toBe("ignored");
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });
  it.each([
    ["usuário desativado", (s: any) => { s.user.deactivatedAt = new Date(); }],
    ["autorização revogada", (s: any) => { s.app.dastAuthorizedAt = null; }],
    ["agendamento desativado", (s: any) => { s.schedule.enabled = false; }],
    ["host alterado", (s: any) => { s.app.url = "https://other.test/"; }],
    ["autorização expirada", (s: any) => { s.app.dastAuthorizedUntil = new Date("2020-01-01"); }],
    ["tenant inconsistente", (s: any) => { s.app.companyId = "other"; }],
    ["aplicação indisponível", (s: any) => { s.app = null; }],
    ["projeto indisponível", (s: any) => { s.project = null; }],
    ["vínculo revogado", (s: any) => { s.member = null; }],
    ["agendamento removido", (s: any) => { s.schedule = null; }],
  ])("nega %s e não permite retry", async (_name, mutate) => {
    const { state, tx, repository } = fixture();
    const expected = { ...state.scan };
    mutate(state);
    expect(await repository.claimScheduledAuthorized("s", expected)).toBe("denied");
    expect(state.scan.status).toBe("FAILED");
    expect(tx.auditLog.create).toHaveBeenCalledTimes(1);
    expect(await repository.claimScheduledAuthorized("s", expected)).toBe("ignored");
  });
  it("rejeita alteração concorrente do alvo persistido", async () => {
    const { state, repository } = fixture();
    const expected = { ...state.scan };
    state.scan.targetUrl = "https://other.test/";
    expect(await repository.claimScheduledAuthorized("s", expected)).toBe("denied");
  });
  it("preserva exceção global por URL para ADMIN", async () => {
    const { state, repository } = fixture();
    Object.assign(state.scan, { applicationId: null, projectId: null, companyId: null });
    Object.assign(state.schedule, { applicationId: null, projectId: null, companyId: null, targetUrl: "https://example.test" });
    state.user.role = "ADMIN";
    expect(await repository.claimScheduledAuthorized("s", { ...state.scan })).toBe("claimed");
  });
});


describe("worker DAST bloqueado", () => {
  it("não chama o runner após negativa e ignora a reexecução", async () => {
    const { state } = fixture();
    const scan = { ...state.scan };
    const run = jest.spyOn(runner, "runScan");
    const repository: any = {
      findById: jest.fn().mockResolvedValueOnce(scan).mockResolvedValueOnce(scan).mockResolvedValueOnce({ ...scan, status: "FAILED" }),
      claimScheduledAuthorized: jest.fn().mockResolvedValue("denied"),
    };
    const watchdog: any = { executar: async (job: any) => job.run({ signal: new AbortController().signal, heartbeat: jest.fn() }) };
    const service = new DastScanService(repository, {} as any, {} as any, {} as any, watchdog, [], {} as any, {} as any);
    expect(await service.processarDaFila("s")).toBe("ignorado");
    expect(await service.processarDaFila("s")).toBe("ignorado");
    expect(repository.claimScheduledAuthorized).toHaveBeenCalledTimes(1);
    expect(run).not.toHaveBeenCalled();
    run.mockRestore();
  });
});


describe("falhas de claim DAST", () => {
  it("repete somente P2034 com rollback e limita a três tentativas", async () => {
    const conflict = new Prisma.PrismaClientKnownRequestError("conflict", { code: "P2034", clientVersion: "test" });
    const transaction = jest.fn().mockRejectedValue(conflict);
    const repository = new DastScanRepository({ $transaction: transaction } as any);
    await expect(repository.claimScheduledAuthorized("s", {} as any)).rejects.toBe(conflict);
    expect(transaction).toHaveBeenCalledTimes(3);
  });
  it("recupera após conflito transitório antes do início", async () => {
    const conflict = new Prisma.PrismaClientKnownRequestError("conflict", { code: "P2034", clientVersion: "test" });
    const transaction = jest.fn().mockRejectedValueOnce(conflict).mockResolvedValueOnce("claimed");
    const repository = new DastScanRepository({ $transaction: transaction } as any);
    await expect(repository.claimScheduledAuthorized("s", {} as any)).resolves.toBe("claimed");
    expect(transaction).toHaveBeenCalledTimes(2);
  });
  it("não repete timeout de commit incerto", async () => {
    const timeout = new Prisma.PrismaClientKnownRequestError("timeout", { code: "P2028", clientVersion: "test" });
    const transaction = jest.fn().mockRejectedValue(timeout);
    const repository = new DastScanRepository({ $transaction: transaction } as any);
    await expect(repository.claimScheduledAuthorized("s", {} as any)).rejects.toBe(timeout);
    expect(transaction).toHaveBeenCalledTimes(1);
  });
  it("persiste falha e propaga à fila sem chamar o runner", async () => {
    const { state } = fixture();
    const scan = { ...state.scan };
    const repository: any = { findById: jest.fn().mockResolvedValue(scan), claimScheduledAuthorized: jest.fn().mockRejectedValue(new Error("interno")), failIfQueued: jest.fn().mockResolvedValue(true) };
    const watchdog = new DastWatchdog({ maxConcurrent: 1, autoStartMonitor: false });
    const service = new DastScanService(repository, {} as any, {} as any, {} as any, watchdog, [], {} as any, {} as any);
    const run = jest.spyOn(runner, "runScan");
    await expect(service.processarDaFila("s")).rejects.toThrow("DAST_START_FAILED");
    expect(repository.failIfQueued).toHaveBeenCalledWith("s", "Falha na fila de execução: não foi possível iniciar o scan");
    expect(run).not.toHaveBeenCalled();
    run.mockRestore();
  });
  it("propaga à fila mesmo quando não consegue persistir a falha", async () => {
    const { state } = fixture();
    const repository: any = { findById: jest.fn().mockResolvedValue({ ...state.scan }), claimScheduledAuthorized: jest.fn().mockRejectedValue(new Error("interno")), failIfQueued: jest.fn().mockRejectedValue(new Error("banco")) };
    const watchdog = new DastWatchdog({ maxConcurrent: 1, autoStartMonitor: false });
    const service = new DastScanService(repository, {} as any, {} as any, {} as any, watchdog, [], {} as any, {} as any);
    await expect(service.processarDaFila("s")).rejects.toThrow("DAST_START_FAILED");
  });
});
