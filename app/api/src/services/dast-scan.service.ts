/**
 * dast-scan.service.ts
 *
 * Orquestração de negócio do módulo DAST — o único lugar que conhece TODAS as
 * peças (zap-runner, pipeline de findings, repository) e a única camada
 * intermediária entre o Controller e o Prisma (via os repositories). Não
 * conhece HTTP nem toca `@prisma/client` diretamente (CLAUDE.md P1).
 *
 * Ownership: PENTESTER só enxerga/cancela os PRÓPRIOS scans (requestedById);
 * ADMIN enxerga e cancela todos. Essa regra fina mora aqui (`getOwnedScan`),
 * não no middleware — `requireRole` só garante CLIENT fora do módulo inteiro.
 *
 * Execução assíncrona sem fila: `create()` grava QUEUED e dispara
 * `runInBackground` SEM AWAIT — quem chamou (controller) já recebe o `id` de
 * volta. O progresso vive inteiramente no banco; o frontend faz polling
 * (Fase 6). É o primeiro fluxo "fire-and-forget" do projeto — mesma ideia de
 * best-effort do push.util.ts, mas aqui o resultado final SEMPRE atualiza o
 * registro (nunca falha silenciosamente pro usuário: um erro inesperado vira
 * FAILED, não um scan pendurado em RUNNING pra sempre).
 *
 * Watchdog (`recoverOrphanedScans`): chamado uma vez no boot do server.ts.
 * Sem isso, reiniciar a API no meio de um scan deixaria o registro em
 * RUNNING/QUEUED pra sempre — ninguém nunca mais cancela nem tenta de novo
 * sem intervenção manual no banco.
 *
 * Concorrência (2026-09-09): `create()` não dispara mais o scan direto — ele
 * ENFILEIRA no `DastWatchdog`, que roda por padrão 1 (configurável) ao mesmo
 * tempo e aborta scan travado. O registro fica em QUEUED até o watchdog dar a
 * vaga; só então vira RUNNING. O progresso (0..100 + fase) é persistido a
 * cada tick do runner, com throttle, porque é o banco — e não a memória —
 * que a UI lê no polling.
 */

import type { DastScan } from "@prisma/client";
import type { DastScanRepository } from "../repositories/dast-scan.repository";
import type { DastFindingRepository } from "../repositories/dast-finding.repository";
import type { AuditLogRepository } from "../repositories/audit-log.repository";
import type { UserRepository } from "../repositories/user.repository";
import { DastScanEntity, type CreateDastScanDTO, type DastScanResponseDTO } from "../models/dast-scan.model";
import { DastFindingEntity, RISK_ORDER, type DastFindingResponseDTO } from "../models/dast-finding.model";
import {
  validateTargetUrl,
  containerNameFor,
  runScan,
  killContainer,
  readReportFile,
  getDockerStatus,
  SCAN_PHASE_LABELS,
  friendlyFailureReason,
  isBaselineUrlAllowed,
  type ScanPhase,
} from "./zap-runner.service";
import type { DastWatchdog, WatchdogRunContext, WatchdogSnapshot } from "./dast-watchdog.service";
import { extractFindingsFromReport, type RiskCounters } from "./dast-findings.service";
import type { Sensor, SensorResult } from "./sensors/sensor.types";
import type { TechSuggestionService } from "./threat-intel/tech-suggestion.service";
import type { DastObservedAsset, DastSensorRun } from "@prisma/client";
import type { UserRole } from "../models/user.model";
import type { ApplicationRepository } from "../repositories/application.repository";
import type { ProjectRepository } from "../repositories/project.repository";
import type { ProjectMemberRepository } from "../repositories/project-member.repository";
import type { JobQueue } from "./queue/job-queue";

/** ADR-056 — repositórios usados para resolver o tenant de um scan a partir da Application/Project. */
export interface DastScanScopeRepositories {
  applications: Pick<ApplicationRepository, "findById">;
  projects: Pick<ProjectRepository, "findById">;
  members: Pick<ProjectMemberRepository, "findOne" | "existsForUserInApplication">;
}

interface ResolvedScanScope {
  companyId: string | null;
  applicationId: string | null;
  projectId: string | null;
}

interface Actor {
  userId: string;
  role: UserRole;
}

/** Payload do GET /api/dast/status — alimenta o banner da tela de DAST. */
export interface DastModuleStatus {
  /** Disponibilidade do motor real; nunca altera a escolha do usuário. */
  dockerAvailable: boolean;
  dockerCheckedAt: string;
  maxConcurrent: number;
  runningCount: number;
  queuedCount: number;
  running: WatchdogSnapshot["running"];
  queued: WatchdogSnapshot["queued"];
  alerts: WatchdogSnapshot["alerts"];
}

export interface DastDiscoveryData {
  profile: "TRADITIONAL_SPIDER_PASSIVE";
  urls: string[];
  limits: { maxDurationMin: number; maxDepth: number; maxChildrenPerNode: number; threadCount: number; maxParseSizeBytes: number };
  processForms: false;
  javascript: false;
  activeScan: false;
}

export interface DastReportData {
  scan: DastScanResponseDTO;
  // Resolvido aqui (não no DastScanResponseDTO — esse é usado por list/getById
  // também, e não vale um join extra ali só pra exibir "quem pediu" na capa
  // do PDF, que só o /report/data precisa).
  requestedByName: string | null;
  counters: { high: number; medium: number; low: number; info: number };
  findings: DastFindingResponseDTO[];
  topFindings: DastFindingResponseDTO[];
  // Derivado do artefato por execução, sem atribuir o perfil novo a scans históricos.
  discovery: DastDiscoveryData | null;
}

/** ADR-056 — o que a execução de um agendamento já conferiu e resolveu antes de pedir o scan. */
/**
 * Scan gerado por agendamento só por URL: todo PENTESTER vê (decisão de
 * 2026-11-19, a mesma visibilidade do agendamento). Os demais continuam
 * visíveis só a quem pediu e ao ADMIN (ADR-056 §7).
 */
export const scanDeAgendamentoPorUrl = (scan: Pick<DastScan, "trigger" | "companyId" | "applicationId" | "projectId">): boolean =>
  scan.trigger === "SCHEDULED" && scan.companyId === null && scan.applicationId === null && scan.projectId === null;

export interface PedidoScanAgendado {
  scheduleId: string;
  requestedById: string;
  targetUrl: string;
  mode: "REAL" | "SIMULATED";
  /** null nos agendamentos só por URL. */
  companyId: string | null;
  applicationId: string | null;
  projectId: string | null;
}

/** Chamado quando um scan AGENDADO termina em FAILED (notificar o criador). */
export type AoFalharScanAgendado = (scan: DastScan) => Promise<void>;
/** F5: scan REAL concluído confere as correções do mesmo alvo (rescan de verificação). */
export type AoConcluirScanReal = (scanId: string) => Promise<unknown>;

export class DastScanService {
  private aoFalharAgendado: AoFalharScanAgendado | null = null;
  private aoConcluirReal: AoConcluirScanReal | null = null;
  constructor(
    private readonly repository: DastScanRepository,
    private readonly findingRepository: DastFindingRepository,
    private readonly auditLogRepository: AuditLogRepository,
    private readonly userRepository: UserRepository,
    private readonly watchdog: DastWatchdog,
    /** Sensores passivos que rodam depois do ZAP, no mesmo job (spec "Sensores e Security Graph"). */
    private readonly sensors: Sensor[],
    /** ADR-056 — resolve companyId/applicationId/projectId sem confiar no body. */
    private readonly scope: DastScanScopeRepositories,
    /**
     * ADR-056 — quem decide QUANDO o scan começa. memory: o próprio watchdog
     * (comportamento de sempre); bullmq: a fila `dast-scan` no Redis, cujo
     * worker chama `processarDaFila`.
     */
    private readonly fila: Pick<JobQueue, "enfileirarDastScan" | "removerDastScanDaFila" | "dastNaFila">,
    /** Threat Intel (ADR-053): tecnologias vistas pelo fingerprint viram sugestão no inventário. Opcional. */
    private readonly techSuggestions?: Pick<TechSuggestionService, "sugerirDoScan">,
  ) {}

  async create(actor: Actor, dto: CreateDastScanDTO): Promise<DastScanEntity> {
    if (!dto.targetUrl || typeof dto.targetUrl !== "string") throw new Error("MISSING_TARGET_URL");

    if (dto.mode === "REAL" && dto.confirmedRealScan !== true) throw new Error("REAL_SCAN_CONFIRMATION_REQUIRED");

    // Alvos internos também fazem parte do produto; formato e credenciais
    // embutidas são validados igualmente nos modos real e simulado.
    const parsed = validateTargetUrl(dto.targetUrl);
    // .href canonicaliza (ex: adiciona "/" no root) — evita que a mesma URL
    // digitada de duas formas ligeiramente diferentes escape o lock abaixo.
    const targetUrl = parsed.href;

    const scope = await this.resolveScope(actor, dto);

    // Checagem do alvo e INSERT na mesma transação com lock: duas requisições
    // simultâneas para o mesmo alvo não podem criar dois scans.
    const created = await this.repository.createIfTargetFree({
      targetUrl,
      requestedById: actor.userId,
      simulated: dto.mode === "SIMULATED",
      ...scope,
    });
    if (!created) throw new Error("SCAN_ALREADY_RUNNING_FOR_TARGET");
    const scan = await this.repository.update(created.id, { containerName: created.simulated ? null : containerNameFor(created.id) });

    await this.auditLogRepository.create({
      actorId: actor.userId,
      companyId: scope.companyId,
      entityType: "DastScan",
      entityId: scan.id,
      action: "CREATE",
      diffJson: JSON.stringify({
        targetUrl,
        mode: dto.mode,
        confirmedRealScan: dto.confirmedRealScan === true,
        applicationId: scope.applicationId,
        projectId: scope.projectId,
      }),
    });

    // Enfileira no watchdog em vez de disparar direto: ele decide QUANDO
    // começar (no máximo N simultâneos) e continua vigiando depois disso.
    let position: number;
    try {
      position = await this.fila.enfileirarDastScan({
        scanId: scan.id,
        targetUrl: scan.targetUrl,
        requestedById: scan.requestedById,
        run: async (ctx) => {
          await this.runInBackground(scan.id, ctx);
        },
      });
    } catch (err) {
      // ADR-056: Redis fora do ar (motor bullmq). O scan fica QUEUED no banco,
      // que é a fonte da verdade, e o boot seguinte do worker o reenfileira.
      // Sem fallback para memória: isso esconderia a falha de infraestrutura.
      this.watchdog.raise("error", scan.id, `Fila indisponível: o scan ficou registrado e será enfileirado quando a fila voltar (${(err as Error).message}).`);
      throw new Error("QUEUE_UNAVAILABLE");
    }
    if (position > 0) {
      await this.repository.update(scan.id, { phase: "QUEUED", progress: 0 });
      this.watchdog.raise("warn", scan.id, `Limite de ${this.watchdog.maxConcurrent} scans simultâneos atingido — este entrou na fila (posição ${position}).`);
    }

    return new DastScanEntity(scan);
  }

  /** ADR-056 — gancho plugado pela factory: o scan não conhece Notification. */
  setAoFalharAgendado(hook: AoFalharScanAgendado): void {
    this.aoFalharAgendado = hook;
  }

  setAoConcluirScanReal(hook: AoConcluirScanReal): void {
    this.aoConcluirReal = hook;
  }

  /**
   * ADR-056 §6 — cria e enfileira o scan de um agendamento, pelo MESMO
   * caminho do manual (fila `dast-scan`). Quem chama (o service de
   * agendamentos) já conferiu autorização, tenant e membro NA EXECUÇÃO.
   * Aqui só o lock "1 scan por alvo" (TARGET_BUSY) e a validação da URL.
   */
  async criarAgendado(pedido: PedidoScanAgendado): Promise<DastScanEntity> {
    const targetUrl = validateTargetUrl(pedido.targetUrl).href;
    const created = await this.repository.createIfTargetFree({
      targetUrl,
      requestedById: pedido.requestedById,
      simulated: pedido.mode === "SIMULATED",
      companyId: pedido.companyId,
      applicationId: pedido.applicationId,
      projectId: pedido.projectId,
      trigger: "SCHEDULED",
      scheduleId: pedido.scheduleId,
    });
    if (!created) throw new Error("TARGET_BUSY");
    const scan = await this.repository.update(created.id, { containerName: created.simulated ? null : containerNameFor(created.id) });
    await this.auditLogRepository.create({
      actorId: pedido.requestedById,
      companyId: pedido.companyId,
      entityType: "DastScan",
      entityId: scan.id,
      action: "CREATE",
      diffJson: JSON.stringify({ targetUrl, mode: pedido.mode, trigger: "SCHEDULED", scheduleId: pedido.scheduleId }),
    });
    try {
      await this.fila.enfileirarDastScan({
        scanId: scan.id,
        targetUrl: scan.targetUrl,
        requestedById: scan.requestedById,
        run: async (ctx) => {
          await this.runInBackground(scan.id, ctx);
        },
      });
    } catch (err) {
      this.watchdog.raise("error", scan.id, `Fila indisponível para o scan agendado: ${(err as Error).message}`);
      throw new Error("QUEUE_UNAVAILABLE");
    }
    return new DastScanEntity(scan);
  }

  async list(actor: Actor): Promise<DastScanEntity[]> {
    const scans = actor.role === "ADMIN" ? await this.repository.findAll() : await this.repository.findVisibleToPentester(actor.userId);
    return scans.map((s) => new DastScanEntity(s));
  }

  async getById(actor: Actor, id: string): Promise<DastScanEntity> {
    const scan = await this.getOwnedScan(actor, id);
    return new DastScanEntity(scan);
  }

  async cancel(actor: Actor, id: string): Promise<DastScanEntity> {
    const scan = await this.getOwnedScan(actor, id);
    if (!new DastScanEntity(scan).isActive()) throw new Error("INVALID_STATUS_TRANSITION");

    // Ordem importa: abortar primeiro faz o runner parar no próximo tick e
    // interromper a execução; o `docker rm -f` derruba o container que
    // já estiver de pé (nenhum, se o scan ainda estava na fila).
    this.watchdog.abort(scan.id, "Scan cancelado pelo usuário.");
    // bullmq: tira o job da fila se ainda não começou. Se o worker já o pegou,
    // a guarda atômica (claimQueued) vê CANCELLED e não roda.
    await this.fila.removerDastScanDaFila(scan.id).catch(() => false);
    if (!scan.simulated) await killContainer(scan.id);
    const updated = await this.repository.update(scan.id, {
      status: "CANCELLED",
      finishedAt: new Date(),
      phase: "CANCELLED",
    });

    await this.auditLogRepository.create({
      actorId: actor.userId,
      companyId: null,
      entityType: "DastScan",
      entityId: scan.id,
      action: "STATUS_CHANGE",
      diffJson: JSON.stringify({ from: scan.status, to: "CANCELLED" }),
    });

    return new DastScanEntity(updated);
  }

  async listFindings(actor: Actor, id: string): Promise<DastFindingEntity[]> {
    await this.getOwnedScan(actor, id);
    const findings = await this.findingRepository.findByScanId(id);
    const sorted = [...findings].sort((a, b) => RISK_ORDER[a.risk] - RISK_ORDER[b.risk]);
    return sorted.map((f) => new DastFindingEntity(f));
  }

  /** Buffer bruto do report.html/report.json — controller decide os headers (CSP sandbox, nosniff). */
  async getReportFile(actor: Actor, id: string, fileName: "report.html" | "report.json"): Promise<Buffer> {
    const scan = await this.getOwnedScan(actor, id);
    if (scan.status !== "COMPLETED") throw new Error("REPORT_NOT_FOUND");
    return readReportFile(scan.id, fileName);
  }

  /** Payload único consolidado — front usa pro PDF client-side (Fase 7) e pra tela de detalhe. */
  async getReportData(actor: Actor, id: string): Promise<DastReportData> {
    const scan = await this.getOwnedScan(actor, id);
    const findings = await this.findingRepository.findByScanId(id);
    const sorted = [...findings].sort((a, b) => RISK_ORDER[a.risk] - RISK_ORDER[b.risk]);
    const responses = sorted.map((f) => new DastFindingEntity(f).toResponse());
    const requester = await this.userRepository.findById(scan.requestedById);

    return {
      scan: new DastScanEntity(scan).toResponse(),
      requestedByName: requester?.name ?? null,
      counters: { high: scan.alertsHigh, medium: scan.alertsMedium, low: scan.alertsLow, info: scan.alertsInfo },
      findings: responses,
      topFindings: responses.slice(0, 10),
      discovery: await this.getDiscovery(scan),
    };
  }

  /** Metadados locais só são lidos depois da autorização do scan em getReportData. */
  private async getDiscovery(scan: DastScan): Promise<DastDiscoveryData | null> {
    if (scan.simulated || scan.status !== "COMPLETED") return null;
    try {
      const data = JSON.parse((await readReportFile(scan.id, "discovery.json")).toString("utf8")) as Record<string, unknown>;
      if (!data || data.profile !== "TRADITIONAL_SPIDER_PASSIVE" || data.targetUrl !== scan.targetUrl
        || data.processForms !== false || data.javascript !== false || data.activeScan !== false
        || !Array.isArray(data.urls) || !data.urls.every((url) => typeof url === "string")) return null;
      const limits = data.limits as DastDiscoveryData["limits"] | undefined;
      if (!limits || ![limits.maxDurationMin, limits.maxDepth, limits.maxChildrenPerNode, limits.threadCount, limits.maxParseSizeBytes]
        .every((value) => Number.isInteger(value) && value > 0)) return null;
      const target = new URL(scan.targetUrl);
      const urls = [...new Set(data.urls.flatMap((raw: string) => {
        try {
          const url = new URL(raw);
          url.hash = "";
          return isBaselineUrlAllowed(url, target) ? [url.href] : [];
        } catch { return []; }
      }))].sort();
      return { profile: "TRADITIONAL_SPIDER_PASSIVE", urls, limits: {
        maxDurationMin: limits.maxDurationMin, maxDepth: limits.maxDepth, maxChildrenPerNode: limits.maxChildrenPerNode,
        threadCount: limits.threadCount, maxParseSizeBytes: limits.maxParseSizeBytes,
      }, processForms: false, javascript: false, activeScan: false };
    } catch {
      // Artefatos ausentes/antigos não mudam a procedência nem impedem o PDF histórico.
      return null;
    }
  }

  /**
   * Estado do módulo pra UI: Docker disponível?, quantos rodando, quantos na
   * fila, alertas recentes. PENTESTER só enxerga os PRÓPRIOS scans nas listas
   * (mesma regra de ownership do resto do módulo), mas vê os CONTADORES
   * agregados — sem eles, "seu scan está na fila" não faria sentido nenhum.
   */
  async getStatus(actor: Actor): Promise<DastModuleStatus> {
    const docker = await getDockerStatus();
    const watchdogSnapshot = this.watchdog.snapshot();
    // ADR-056: a fila de espera vem do motor (memória ou Redis); quem está
    // rodando e os alertas continuam vindo do watchdog deste processo.
    const snapshot: WatchdogSnapshot = { ...watchdogSnapshot, ...(await this.queuedSnapshot()) };
    const isAdmin = actor.role === "ADMIN";

    return {
      dockerAvailable: docker.available,
      dockerCheckedAt: docker.checkedAt,
      maxConcurrent: snapshot.maxConcurrent,
      runningCount: snapshot.runningCount,
      queuedCount: snapshot.queuedCount,
      running: isAdmin ? snapshot.running : snapshot.running.filter((r) => r.requestedById === actor.userId),
      queued: isAdmin ? snapshot.queued : snapshot.queued.filter((q) => q.requestedById === actor.userId),
      alerts: isAdmin ? snapshot.alerts : snapshot.alerts.filter((a) => a.scanId === null || this.isOwnAlert(a.scanId, snapshot, actor.userId)),
    };
  }

  private async queuedSnapshot(): Promise<Pick<WatchdogSnapshot, "queued" | "queuedCount">> {
    const fila = await this.fila.dastNaFila();
    const scans = new Map((await this.repository.findByIds(fila.map((f) => f.scanId))).map((s) => [s.id, s]));
    const queued = fila.flatMap((f, index) => {
      const scan = scans.get(f.scanId);
      return scan ? [{ scanId: f.scanId, targetUrl: scan.targetUrl, requestedById: scan.requestedById, queuedAt: f.queuedAt, position: index + 1 }] : [];
    });
    return { queued, queuedCount: queued.length };
  }

  /**
   * ADR-056 — processor do worker BullMQ. Só roda scan ainda QUEUED (guarda
   * de idempotência); executa sob o watchdog deste processo, para pulso,
   * abort por travamento, alertas e banner continuarem iguais, e só resolve
   * quando o scan termina (o job ocupa a vaga o tempo certo).
   */
  async processarDaFila(scanId: string): Promise<"executado" | "ignorado"> {
    const scan = await this.repository.findById(scanId);
    if (!scan || scan.status !== "QUEUED") return "ignorado";
    let executou = false;
    let falhou = false;
    await this.watchdog.executar({
      scanId: scan.id,
      targetUrl: scan.targetUrl,
      requestedById: scan.requestedById,
      run: async (ctx) => {
        try {
          executou = await this.runInBackground(scan.id, ctx);
        } catch {
          // Watchdog libera a vaga mesmo com erro; devolvemos a falha à fila.
          falhou = true;
        }
      },
    });
    if (falhou) throw new Error("DAST_START_FAILED");
    return executou ? "executado" : "ignorado";
  }

  /**
   * ADR-056 — job DAST que o BullMQ deu como falho sem o scan ter começado
   * (ex.: worker morreu entre pegar o job e tomar o scan). O scan não pode
   * ficar QUEUED para sempre: vira FAILED com o motivo. Scan que já começou
   * tem dono (runInBackground/markFinished) e não é tocado.
   */
  async marcarFalhaDaFila(scanId: string, motivo: string): Promise<boolean> {
    const marcou = await this.repository.failIfQueued(scanId, `Falha na fila de execução: ${motivo}`);
    if (marcou) this.watchdog.raise("error", scanId, `Scan não pôde ser executado pela fila: ${motivo}`);
    return marcou;
  }

  /**
   * ADR-056 — boot do worker no motor bullmq (substitui recoverOrphanedScans):
   *  - RUNNING: nenhum worker sobreviveu ao processo → container morto e FAILED, como antes;
   *  - QUEUED: SOBREVIVE. Se o job não estiver vivo no Redis, volta para a
   *    fila (o MySQL é a fonte da verdade), na ordem de criação.
   */
  async recuperarParaFila(garantirNaFila: (scanId: string) => Promise<boolean>): Promise<{ falhados: number; reenfileirados: number; naFila: number }> {
    const pendentes = (await this.repository.findActiveOrQueued()).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    let falhados = 0;
    let reenfileirados = 0;
    let naFila = 0;
    for (const scan of pendentes) {
      if (scan.status === "RUNNING") {
        await this.failOrphan(scan);
        falhados++;
      } else {
        naFila++;
        if (await garantirNaFila(scan.id)) reenfileirados++;
      }
    }
    return { falhados, reenfileirados, naFila };
  }

  /** Alerta só aparece pro PENTESTER se for de um scan dele que o watchdog ainda conhece. */
  private isOwnAlert(scanId: string, snapshot: WatchdogSnapshot, userId: string): boolean {
    return (
      snapshot.running.some((r) => r.scanId === scanId && r.requestedById === userId) ||
      snapshot.queued.some((q) => q.scanId === scanId && q.requestedById === userId)
    );
  }

  /**
   * Watchdog de boot — chamado uma vez em server.ts antes do `app.listen`.
   * Todo scan QUEUED/RUNNING no momento do boot só pode existir porque o
   * processo anterior morreu no meio (crash, deploy, reinício manual): não
   * há fila nem processo sobrevivente que ainda esteja "de fato" rodando
   * aquele container. Marca FAILED com uma mensagem que deixa isso explícito.
   */
  async recoverOrphanedScans(): Promise<number> {
    const orphans = await this.repository.findActiveOrQueued();
    for (const scan of orphans) await this.failOrphan(scan);
    return orphans.length;
  }

  private async failOrphan(scan: DastScan): Promise<void> {
    if (!scan.simulated) await killContainer(scan.id);
    await this.repository.update(scan.id, {
      status: "FAILED",
      errorMessage: "Scan interrompido por reinício do servidor",
      finishedAt: new Date(),
    });
    // Não existe "usuário sistema" no schema (actorId é FK obrigatória) —
    // atribuir ao próprio requestedById mantém a trilha íntegra; o
    // diffJson deixa claro que foi o watchdog, não uma ação do usuário.
    await this.auditLogRepository.create({
      actorId: scan.requestedById,
      companyId: scan.companyId,
      entityType: "DastScan",
      entityId: scan.id,
      action: "STATUS_CHANGE",
      diffJson: JSON.stringify({ from: scan.status, to: "FAILED", reason: "watchdog_boot" }),
    });
  }

  // ==========================================================================
  // Privados
  // ==========================================================================

  /** Status de cada sensor do scan (chips da tela). Mesma regra de dono que os findings. */
  async listSensorRuns(actor: Actor, id: string): Promise<DastSensorRun[]> {
    await this.getOwnedScan(actor, id);
    return this.repository.findSensorRuns(id);
  }

  async listAssets(actor: Actor, id: string): Promise<DastObservedAsset[]> {
    await this.getOwnedScan(actor, id);
    return this.repository.findAssets(id);
  }

  /**
   * Registra o ZAP como sensor e roda os passivos em sequência. Nada aqui
   * derruba o scan: um sensor que falha vira UNAVAILABLE/ERROR gravado e um
   * aviso devolvido para o `warningMessage` — nunca dado simulado no modo real.
   */
  private async runSensors(
    scan: DastScan,
    simulated: boolean,
    zapDurationMs: number | undefined,
    signal: AbortSignal,
    pulso: () => void,
  ): Promise<string[]> {
    const avisos: string[] = [];
    const agora = new Date();
    const duracaoZap = zapDurationMs ?? 0;
    await this.gravarExecucao(scan.id, "zap", agora, duracaoZap, {
      status: "OK",
      message: simulated ? "Resultado simulado (scan de demonstração)." : "Spider + varredura passiva concluídos.",
      findings: [],
    });

    const tecnologias: { nome: string; versao: string | null }[] = [];
    const cpes: string[] = [];
    for (const sensor of this.sensors) {
      const inicio = new Date();
      let resultado: SensorResult;
      try {
        pulso();
        resultado = await sensor.run({ targetUrl: scan.targetUrl, simulated, signal, pulso });
        if (resultado.findings.length > 0) await this.repository.persistFindingsAndUpdateCounters(scan.id, resultado.findings);
        if (resultado.assets?.length) await this.repository.saveAssets(scan.id, sensor.key, resultado.assets);
        for (const a of resultado.assets ?? []) {
          if (a.kind !== "TECHNOLOGY") continue;
          if (typeof a.metadata?.cpe === "string") cpes.push(a.metadata.cpe);
          else if (typeof a.metadata?.nome === "string") tecnologias.push({ nome: a.metadata.nome, versao: typeof a.metadata.versao === "string" ? a.metadata.versao : null });
        }
      } catch (err) {
        resultado = { status: "ERROR", message: `Falha no sensor ${sensor.key}: ${(err as Error).message}`, findings: [] };
      }
      await this.gravarExecucao(scan.id, sensor.key, inicio, Date.now() - inicio.getTime(), resultado);
      if (resultado.status === "UNAVAILABLE" || resultado.status === "ERROR") {
        avisos.push(`Sensor ${sensor.key}: ${resultado.message ?? resultado.status}`);
        this.watchdog.raise("warn", scan.id, `Sensor ${sensor.key} ${resultado.status}: ${resultado.message ?? ""}`);
      }
    }
    // Threat Intel (D19.5): só de scan real — tecnologia de resultado simulado não existe no alvo.
    if (!simulated && this.techSuggestions && (tecnologias.length > 0 || cpes.length > 0)) {
      try {
        await this.techSuggestions.sugerirDoScan(scan.id, scan.targetUrl, tecnologias, cpes, scan.companyId);
      } catch (err) {
        console.warn(`[DAST] falha ao sugerir tecnologias do scan ${scan.id} para o inventário`, err);
      }
    }
    return avisos;
  }

  private async gravarExecucao(scanId: string, sensorKey: string, inicio: Date, durationMs: number, resultado: SensorResult): Promise<void> {
    try {
      await this.repository.saveSensorRun(scanId, {
        sensorKey,
        status: resultado.status,
        message: resultado.message ?? null,
        startedAt: inicio,
        finishedAt: new Date(inicio.getTime() + durationMs),
        durationMs: Math.round(durationMs),
      });
    } catch (err) {
      // O status do sensor é informativo; perder o registro não pode reprovar um scan já concluído.
      console.warn(`[DAST] falha ao gravar execução do sensor ${sensorKey} do scan ${scanId}`, err);
    }
  }

  /**
   * ADR-056 (SEC2/SEC3) — o scan manual pode dizer de qual aplicação/projeto
   * ele é, mas o companyId SEMPRE vem da Application no banco. Sem
   * applicationId nem projectId, o scan continua sem tenant, como antes.
   *
   * PENTESTER precisa ser membro do projeto informado; sem projeto, membro de
   * algum projeto da aplicação. ADMIN pode qualquer aplicação ativa.
   * A visibilidade dos scans não muda (ADR-056 §7): continua por requester.
   */
  private async resolveScope(actor: Actor, dto: CreateDastScanDTO): Promise<ResolvedScanScope> {
    if (!dto.applicationId && !dto.projectId) return { companyId: null, applicationId: null, projectId: null };

    let projectId: string | null = null;
    let applicationId = dto.applicationId ?? null;
    if (dto.projectId) {
      const project = await this.scope.projects.findById(dto.projectId);
      if (!project) throw new Error("PROJECT_NOT_FOUND");
      if (applicationId && applicationId !== project.applicationId) throw new Error("PROJECT_APPLICATION_MISMATCH");
      projectId = project.id;
      applicationId = project.applicationId;
    }

    const application = applicationId ? await this.scope.applications.findById(applicationId) : null;
    if (!application || !application.isActive) throw new Error("APPLICATION_NOT_FOUND");

    if (actor.role !== "ADMIN") {
      const allowed = projectId
        ? !!(await this.scope.members.findOne(projectId, actor.userId))
        : await this.scope.members.existsForUserInApplication(actor.userId, application.id);
      if (!allowed) throw new Error("FORBIDDEN");
    }

    return { companyId: application.companyId, applicationId: application.id, projectId };
  }

  private async getOwnedScan(actor: Actor, id: string): Promise<DastScan> {
    const scan = await this.repository.findById(id);
    if (!scan) throw new Error("SCAN_NOT_FOUND");
    if (actor.role !== "ADMIN" && scan.requestedById !== actor.userId && !scanDeAgendamentoPorUrl(scan)) throw new Error("FORBIDDEN");
    return scan;
  }

  private async canStartQueuedScan(scan: DastScan): Promise<boolean> {
    const requester = await this.userRepository.findById(scan.requestedById);
    if (!requester || requester.deactivatedAt || (requester.role !== "ADMIN" && requester.role !== "PENTESTER")) {
      return false;
    }
    if (!scan.applicationId) return scan.companyId === null && scan.projectId === null;
    const application = await this.scope.applications.findById(scan.applicationId);
    if (!application?.isActive || application.companyId !== scan.companyId) return false;
    if (scan.projectId) {
      const project = await this.scope.projects.findById(scan.projectId);
      if (project?.applicationId !== application.id || project.companyId !== application.companyId) return false;
      return requester.role === "ADMIN" || !!(await this.scope.members.findOne(project.id, requester.id));
    }
    return requester.role === "ADMIN" || this.scope.members.existsForUserInApplication(requester.id, application.id);
  }

  /** Devolve false quando o scan não foi tomado (já não estava QUEUED): nada foi executado. */
  private async runInBackground(scanId: string, ctx: WatchdogRunContext): Promise<boolean> {
    const scan = await this.repository.findById(scanId);
    if (!scan || scan.status !== "QUEUED") return false;
    if (scan.trigger === "SCHEDULED") {
      // O claim é o ponto de linearização: revogações posteriores não cancelam
      // uma execução já iniciada; nenhum lock é mantido durante o runner.
      let result: "claimed" | "denied" | "ignored";
      try {
        result = await this.repository.claimScheduledAuthorized(scanId, scan);
      } catch {
        // Se o banco permitir, encerra QUEUED inclusive no driver memory; o
        // worker BullMQ também recebe erro e tentará registrar falha na fila.
        await this.marcarFalhaDaFila(scanId, "não foi possível iniciar o scan");
        throw new Error("DAST_START_FAILED");
      }
      if (result !== "claimed") {
        if (result === "denied" && this.aoFalharAgendado) {
          await this.aoFalharAgendado({ ...scan, status: "FAILED", errorMessage: "O responsável ou o escopo do scan não está mais autorizado." }).catch((e: unknown) =>
            console.error(`[DAST] não notificou falha do scan agendado ${scan.id}`, e),
          );
        }
        return false;
      }
    } else {
      if (!await this.canStartQueuedScan(scan)) {
        await this.repository.failIfQueued(scan.id, "O responsável ou o escopo do scan não está mais autorizado.");
        return false;
      }
      const claimed = await this.repository.claimQueued(scanId, {
        startedAt: new Date(), phase: "STARTING", progress: 0,
        simulated: scan.simulated, warningMessage: null,
      });
      if (!claimed) return false;
    }

    try {
      const outcome = await runScan({
        scanId,
        mode: scan.simulated ? "SIMULATED" : "REAL",
        targetUrl: scan.targetUrl,
        signal: ctx.signal,
        onProgress: this.makeProgressSink(scanId, ctx),
      });

      if (outcome.status === "FAILED" || !outcome.jsonReportPath) {
        // Abort do watchdog e cancelamento do usuário chegam aqui como
        // SCAN_CANCELLED. Se o registro já é CANCELLED (usuário), markFinished
        // descarta sozinho; se ainda é RUNNING, foi o watchdog — e aí a razão
        // do abort é a mensagem que o usuário precisa ler.
        const reason =
          outcome.errorMessage === "SCAN_CANCELLED"
            ? String(ctx.signal.reason ?? "Scan interrompido.")
            : (outcome.errorMessage ?? "Falha desconhecida na execução do scan");
        await this.markFinished(scan, "FAILED", outcome.durationMs, `${reason}: ${friendlyFailureReason(reason)}`);
        return true;
      }

      // A demonstração NÃO interrompe de verdade o timer interno quando
      // cancel() é chamado (só o Docker real morre na hora via
      // killContainer) — sem esta checagem, um scan cancelado enquanto
      // "rodava" simulado ainda tentaria persistir findings de um registro
      // que já não está mais RUNNING (ou nem existe mais).
      const stillRunning = await this.repository.findById(scanId);
      if (!stillRunning || stillRunning.status !== "RUNNING") return true;

      let counters: RiskCounters;
      try {
        const candidates = await extractFindingsFromReport(outcome.jsonReportPath, scan.targetUrl);
        counters = await this.repository.persistFindingsAndUpdateCounters(scanId, candidates);
      } catch (parseErr) {
        await this.markFinished(
          scan,
          "FAILED",
          outcome.durationMs,
          `Falha ao processar report.json: ${(parseErr as Error).message}`,
          outcome.htmlReportPath,
          outcome.jsonReportPath,
        );
        return true;
      }

      void counters; // já refletido no banco via persistFindingsAndUpdateCounters; aqui só pra deixar o fluxo explícito
      const avisosDosSensores = await this.runSensors(scan, outcome.simulated, outcome.durationMs, ctx.signal, () =>
        // Sensores lentos (fila do NVD) pulsam o watchdog para não serem tomados por travados.
        ctx.heartbeat("REPORT", 99),
      );
      if (outcome.simulated) {
        this.watchdog.raise("warn", scanId, outcome.warningMessage ?? "Scan concluído com resultado simulado.");
      }
      const avisos = [outcome.warningMessage, ...avisosDosSensores].filter((a): a is string => !!a);
      await this.markFinished(scan, "COMPLETED", outcome.durationMs, null, outcome.htmlReportPath, outcome.jsonReportPath, {
        simulated: outcome.simulated,
        warningMessage: avisos.length ? avisos.join(" ") : null,
      });
    } catch (err) {
      // Erro inesperado fora do contrato normal do runner (ex: falha de I/O
      // no host) — nunca deixa o scan pendurado em RUNNING pra sempre.
      this.watchdog.raise("error", scanId, `Erro inesperado na execução: ${(err as Error).message}`);
      await this.markFinished(scan, "FAILED", undefined, (err as Error).message || "DOCKER_UNAVAILABLE");
    }
    return true;
  }

  /**
   * Devolve o callback de progresso do runner. Duas coisas acontecem a cada
   * tick: pulso no watchdog (barato, memória) e escrita no banco (cara).
   *
   * O throttle existe por causa da segunda: o runner pulsa a cada ~3s por
   * scan, e uma escrita por tick multiplicada por N scans simultâneos é
   * tráfego de banco puro desperdício quando o percentual nem mudou. Grava só
   * quando a FASE muda ou quando o percentual andou pelo menos 1 ponto — e,
   * ainda assim, no máximo uma vez por segundo.
   */
  private makeProgressSink(scanId: string, ctx: WatchdogRunContext): (progress: { percent: number; phase: ScanPhase; message: string }) => void {
    let lastPersistedPercent = -1;
    let lastPersistedPhase: string | null = null;
    let lastWriteAt = 0;

    return (progress) => {
      ctx.heartbeat(progress.phase, progress.percent);

      const phaseChanged = progress.phase !== lastPersistedPhase;
      const percentChanged = progress.percent !== lastPersistedPercent;
      const now = Date.now();
      if (!phaseChanged && (!percentChanged || now - lastWriteAt < 1000)) return;

      lastPersistedPercent = progress.percent;
      lastPersistedPhase = progress.phase;
      lastWriteAt = now;

      // Sem await: o progresso é informativo, e travar o polling do ZAP
      // esperando o MySQL não ajuda ninguém. Falha de escrita vira aviso, não
      // interrompe o scan.
      // Condicionado a RUNNING: um cancelamento que já gravou CANCELLED não é reescrito por um tick atrasado.
      void this.repository
        .updateIfRunning(scanId, { progress: progress.percent, phase: progress.phase })
        .catch((err: unknown) => {
          console.warn(`[DAST] falha ao gravar progresso do scan ${scanId} (${SCAN_PHASE_LABELS[progress.phase]})`, err);
        });
    };
  }

  private async markFinished(
    scan: DastScan,
    status: "COMPLETED" | "FAILED",
    durationMs: number | undefined,
    errorMessage: string | null | undefined,
    htmlReportPath?: string,
    jsonReportPath?: string,
    extra?: { simulated: boolean; warningMessage: string | null },
  ): Promise<void> {
    // Corrida real: o usuário pode cancelar enquanto o scan roda em background.
    // A checagem de RUNNING fica no próprio UPDATE (sem ler antes, para não
    // haver janela entre ler e gravar): se o registro já virou CANCELLED, nada
    // é escrito — quem cancelou já decidiu o estado final, o resultado tardio é descartado.
    const finalizou = await this.repository.updateIfRunning(scan.id, {
      status,
      finishedAt: new Date(),
      ...(durationMs !== undefined ? { durationMs } : {}),
      errorMessage: errorMessage ?? null,
      ...(htmlReportPath ? { htmlReportPath } : {}),
      ...(jsonReportPath ? { jsonReportPath } : {}),
      // 100% mesmo em FAILED: a barra para de andar, não volta pra trás.
      progress: 100,
      phase: status === "COMPLETED" ? (extra?.simulated ? "SIMULATED" : "DONE") : "FAILED",
      simulated: extra?.simulated ?? scan.simulated,
      warningMessage: extra?.warningMessage ?? null,
    });
    if (!finalizou) return;
    await this.auditLogRepository.create({
      actorId: scan.requestedById,
      companyId: scan.companyId,
      entityType: "DastScan",
      entityId: scan.id,
      action: "STATUS_CHANGE",
      diffJson: JSON.stringify({ from: scan.status, to: status }),
    });
    // ADR-056: scan agendado que falha avisa quem criou o agendamento (falha
    // real é FAILED, nunca simulado). Falha ao notificar não muda o scan.
    if (status === "FAILED" && scan.trigger === "SCHEDULED" && this.aoFalharAgendado) {
      await this.aoFalharAgendado({ ...scan, status: "FAILED", errorMessage: errorMessage ?? null }).catch((e: unknown) =>
        console.error(`[DAST] não notificou a falha do scan agendado ${scan.id}`, e),
      );
    }
    // F5: só scan REAL concluído prova correção; falhar aqui não muda o scan.
    if (status === "COMPLETED" && !(extra?.simulated ?? scan.simulated) && this.aoConcluirReal) {
      await this.aoConcluirReal(scan.id).catch((e: unknown) => console.error(`[DAST] não verificou correções pelo scan ${scan.id}`, e));
    }
  }
}
