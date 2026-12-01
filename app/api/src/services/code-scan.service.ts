/**
 * code-scan.service.ts
 *
 * O QUE FAZ
 * Importação de relatórios SAST/SCA (SARIF e CycloneDX) para um Project e o
 * que o pentester faz com eles depois (ADR-052):
 *
 *  1. IMPORTAR — lê o arquivo, compara com a importação anterior do mesmo
 *     projeto/formato/ferramenta e grava achados novos, persistentes e o
 *     total de resolvidos. Achado que persiste HERDA a triagem anterior.
 *  2. TRIAR — confirmado / falso-positivo / risco aceito, com nota.
 *  3. PROMOVER — vira `Vulnerability` do próprio projeto, com vetor CVSS
 *     revisado por humano (RN10), SLA e VRS — o mesmo caminho do DAST.
 *  4. COMPARAR — o que apareceu, o que persiste e o que sumiu desde a
 *     importação anterior (inclusive quais promovidas podem ter sido corrigidas).
 *
 * OWNERSHIP E TENANCY
 * Diferente do DAST (silo por usuário, ADR-029), a importação nasce DENTRO
 * de um Project: companyId e applicationId são herdados dele, nunca lidos do
 * request (SEC2). Pode importar, ver, triar e promover: ADMIN, ou o PENTESTER
 * membro do projeto — a mesma regra de escrita de Vulnerability. CLIENT não
 * vê achados não triados (o mesmo motivo do silo DAST: ruído de ferramenta
 * não é finding do produto até um humano dizer que é).
 */

import type { SbomOsvService } from "./sbom-osv.service";
import type { DastTriageStatus, Project, Vulnerability } from "@prisma/client";
import type {
  CodeFindingWithRelations,
  CodeScanImportWithUploader,
  CodeScanRepository,
  CreateCodeFindingData,
} from "../repositories/code-scan.repository";
import type { ProjectRepository } from "../repositories/project.repository";
import type { ProjectMemberRepository } from "../repositories/project-member.repository";
import type { VulnerabilityRepository } from "../repositories/vulnerability.repository";
import type { AuditLogRepository } from "../repositories/audit-log.repository";
import type { ApplicationRepository } from "../repositories/application.repository";
import type { SlaPolicyService } from "./sla-policy.service";
import type { TechSuggestionService } from "./threat-intel/tech-suggestion.service";
import type { NotificationRepository } from "../repositories/notification.repository";
import type { SlaMonitorRepository } from "../repositories/sla-monitor.repository";
import type { UserRole } from "../models/user.model";
import {
  emptySeverityCounts,
  toFindingResponse,
  toImportResponse,
  type CodeFindingResponseDTO,
  type CodeScanImportResponseDTO,
  type PromotedVulnerabilityRef,
} from "../models/code-scan.model";
import {
  CODE_SEVERITY_ORDER,
  buildCodePromotionDraft,
  parseCodeReport,
  type CodePromotionDraft,
  type CodeSeverity,
} from "../utils/code-import.util";
import {
  notaDaSugestaoAceita,
  preTriar,
  type CodeContext,
  type CodeSignal,
  type DastConfirmadoInput,
  type SignalSources,
} from "../utils/code-pretriage.util";
import { owaspCategoryForCwe } from "../utils/dast-promotion.util";
import { calculateCvss } from "../utils/cvss.util";
import { computeSlaCycle } from "../utils/sla.util";
import { calcularVrs } from "../utils/vrs.util";
import { linkDoAchado } from "../utils/sla-monitor.util";

interface Actor {
  userId: string;
  role: UserRole;
}

const TRIAGE_STATUSES: DastTriageStatus[] = ["NEW", "CONFIRMED", "FALSE_POSITIVE", "ACCEPTED_RISK"];

export interface ImportFileInput {
  originalName: string;
  buffer: Buffer;
}

export interface CodeTriageDTO {
  triageStatus: DastTriageStatus;
  note?: string | null;
}

export interface CodePromoteDTO {
  title: string;
  description: string;
  owaspCategory: string;
  cvssVector: string;
  impact?: string;
  recommendation?: string;
}

export interface CodeComparisonEntry {
  fingerprint: string;
  title: string;
  severity: CodeSeverity;
  category: string;
  location: string | null;
  promotedVulnerability: PromotedVulnerabilityRef | null;
}

export interface CodeImportComparison {
  headImport: CodeScanImportResponseDTO;
  baseImport: CodeScanImportResponseDTO | null;
  introduced: CodeComparisonEntry[];
  persisted: CodeComparisonEntry[];
  /** Sumiu do relatório novo. Se foi promovido, a Vulnerability é candidata a reteste/FIXED — decisão humana. */
  resolved: CodeComparisonEntry[];
  /**
   * CODE-FUT-03: está NESTE relatório, mas a Vulnerability promovida foi marcada FIXED ANTES dele
   * ser importado — a correção não se confirmou. Só a importação mais recente da ferramenta
   * sugere (uma mais nova pode já não ter o achado). É sugestão: reabrir é decisão humana.
   */
  reopenCandidates: CodeComparisonEntry[];
}

export class CodeScanService {
  constructor(
    private readonly repository: CodeScanRepository,
    private readonly projectRepository: ProjectRepository,
    private readonly projectMemberRepository: ProjectMemberRepository,
    private readonly vulnerabilityRepository: VulnerabilityRepository,
    private readonly auditLogRepository: AuditLogRepository,
    private readonly slaPolicyService: SlaPolicyService,
    private readonly applicationRepository: ApplicationRepository,
    /** Threat Intel (ADR-053): componentes de um SBOM viram sugestão no inventário da empresa. Opcional. */
    private readonly techSuggestions?: Pick<TechSuggestionService, "sugerirDoSbom">,
    /** CODE-FUT-02: SBOM sem `vulnerabilities` consulta o OSV pelos purl. Opcional. */
    private readonly sbomOsv?: Pick<SbomOsvService, "enriquecer">,
    /** FILA-FUT-01: quem é avisado quando uma correção é confirmada. Opcional, como o de cima. */
    private readonly avisos?: {
      notificacoes: Pick<NotificationRepository, "criarVarias">;
      destinatarios: Pick<SlaMonitorRepository, "destinatariosDoAchado">;
    },
  ) {}

  // ==========================================================================
  // 1. Importação
  // ==========================================================================

  async importReport(actor: Actor, projectId: string | undefined, file: ImportFileInput | undefined): Promise<CodeScanImportResponseDTO> {
    if (!projectId) throw new Error("MISSING_PROJECT_ID");
    if (!file || file.buffer.length === 0) throw new Error("MISSING_FILE");

    const project = await this.getAccessibleProject(actor, projectId);
    const lido = parseCodeReport(file.buffer.toString("utf8"));
    const report = this.sbomOsv ? await this.sbomOsv.enriquecer(lido) : lido;

    const baseline = await this.repository.findLatestComparable(project.id, report.format, report.toolName);
    const baseFindings = baseline ? await this.repository.findSummariesByImport(baseline.id) : [];
    const baseByFingerprint = new Map(baseFindings.map((f) => [f.fingerprint, f]));
    const newFingerprints = new Set(report.findings.map((f) => f.fingerprint));

    let persisted = 0;
    const rows: CreateCodeFindingData[] = report.findings.map((f) => {
      const anterior = baseByFingerprint.get(f.fingerprint);
      if (anterior) persisted++;
      // Herda só triagem de fato feita: NEW não é decisão, é ausência dela.
      const herda = anterior && anterior.triageStatus !== "NEW";
      return {
        ...f,
        projectId: project.id,
        companyId: project.companyId, // herdado do Project (SEC2)
        triageStatus: herda ? anterior.triageStatus : "NEW",
        triageNote: herda ? anterior.triageNote : null,
        triagedById: herda ? anterior.triagedById : null,
        triagedAt: herda ? anterior.triagedAt : null,
        triageInherited: Boolean(herda),
      };
    });
    const resolved = baseFindings.filter((f) => !newFingerprints.has(f.fingerprint)).length;

    const created = await this.repository.createImportWithFindings(
      {
        projectId: project.id,
        companyId: project.companyId,
        format: report.format,
        toolName: report.toolName,
        toolVersion: report.toolVersion,
        fileName: (file.originalName || "relatorio.json").slice(0, 255),
        uploadedById: actor.userId,
        previousImportId: baseline?.id ?? null,
        totalFindings: rows.length,
        newFindings: rows.length - persisted,
        persistedFindings: persisted,
        resolvedFindings: resolved,
        componentsCount: report.componentsCount,
        warningMessage: report.warnings.length > 0 ? report.warnings.join("\n") : null,
      },
      rows,
    );

    // D19.5: o SBOM alimenta o inventário como SUGESTÃO; falhar aqui não desfaz a importação.
    if (report.components.length > 0 && this.techSuggestions) {
      try {
        await this.techSuggestions.sugerirDoSbom(project.companyId, created.id, report.components);
      } catch (err) {
        console.warn(`[SAST/SCA] falha ao sugerir tecnologias da importação ${created.id}`, err);
      }
    }

    await this.auditLogRepository.create({
      actorId: actor.userId,
      companyId: project.companyId,
      entityType: "CodeScanImport",
      entityId: created.id,
      action: "CREATE",
      diffJson: JSON.stringify({
        projectId: project.id,
        format: report.format,
        toolName: report.toolName,
        total: rows.length,
        new: rows.length - persisted,
        persisted,
        resolved,
      }),
    });

    // FILA-FUT-01: efeito colateral, como as sugestões acima; falhar não desfaz a importação.
    try {
      await this.verificarCorrecoes(actor, project, created, report.format, report.toolName, newFingerprints);
    } catch (err) {
      console.warn(`[SAST/SCA] falha ao verificar correções da importação ${created.id}`, err);
    }

    return (await this.withSeverityCounts([created]))[0];
  }

  /**
   * FILA-FUT-01 (recorte SAST/SCA, decisão do Rafael em 2026-11-28): uma
   * importação da mesma ferramenta CONFIRMA a correção de uma Vulnerability em
   * FIXED quando o achado de origem não aparece mais nela e ela foi feita
   * DEPOIS do → FIXED (mesma prova de ordem dos candidatos a reabrir,
   * CODE-FUT-03). Só marca e avisa: FIXED → CLOSED continua humano.
   * Se o achado voltar, a marca sai (a correção deixou de estar provada).
   */
  private async verificarCorrecoes(
    actor: Actor,
    project: Project,
    imp: { id: string; createdAt: Date },
    format: string,
    toolName: string,
    fingerprintsDaImportacao: Set<string>,
  ): Promise<void> {
    const corrigidas = await this.repository.findFixedPromotionsForTool(project.id, format, toolName);
    if (corrigidas.length === 0) return;

    const desfazer = corrigidas.filter((c) => fingerprintsDaImportacao.has(c.fingerprint) && c.vulnerability.fixVerifiedAt);
    const candidatas = corrigidas.filter((c) => !fingerprintsDaImportacao.has(c.fingerprint) && !c.vulnerability.fixVerifiedAt);
    const fixedAt = await this.auditLogRepository.findLastFixedAtByEntityIds([...new Set(candidatas.map((c) => c.vulnerability.id))]);
    // Sem → FIXED na trilha não há como provar a ordem: não confirma (igual ao CODE-FUT-03).
    const confirmar = [
      ...new Map(
        candidatas
          .filter((c) => {
            const quando = fixedAt.get(c.vulnerability.id);
            return quando !== undefined && quando < imp.createdAt;
          })
          .map((c) => [c.vulnerability.id, c.vulnerability]),
      ).values(),
    ];

    if (confirmar.length > 0) await this.vulnerabilityRepository.marcarCorrecoesVerificadas(confirmar.map((v) => v.id), imp.id, imp.createdAt);
    if (desfazer.length > 0) await this.vulnerabilityRepository.desfazerVerificacoes([...new Set(desfazer.map((c) => c.vulnerability.id))]);

    for (const [lista, acao] of [
      [confirmar, "FIX_VERIFIED"],
      [[...new Map(desfazer.map((c) => [c.vulnerability.id, c.vulnerability])).values()], "FIX_UNVERIFIED"],
    ] as const) {
      for (const v of lista) {
        await this.auditLogRepository.create({
          actorId: actor.userId,
          companyId: v.companyId,
          entityType: "Vulnerability",
          entityId: v.id,
          action: acao,
          diffJson: JSON.stringify({ importId: imp.id, toolName }),
        });
      }
    }

    if (!this.avisos || confirmar.length === 0) return;
    const destinatarios = (await this.avisos.destinatarios.destinatariosDoAchado(project.companyId, project.id)).filter((id) => id !== actor.userId);
    await this.avisos.notificacoes.criarVarias(
      destinatarios.flatMap((userId) =>
        confirmar.map((v) => ({
          userId,
          category: "FIX_VERIFIED",
          title: "Correção verificada",
          message: `"${v.title}" não aparece mais na importação ${toolName}. A correção está confirmada e pode ser fechada.`,
          link: linkDoAchado(v.id),
        })),
      ),
    );
  }

  /** Sem projectId: a página global "SAST/SCA" — importações de todos os projetos visíveis ao ator. */
  async listImports(actor: Actor, projectId: string | undefined): Promise<CodeScanImportResponseDTO[]> {
    if (!projectId) {
      if (actor.role !== "ADMIN" && actor.role !== "PENTESTER") throw new Error("FORBIDDEN");
      const visible = await this.repository.listImportsVisibleTo(actor.userId, actor.role === "ADMIN");
      return this.withSeverityCounts(visible);
    }
    const project = await this.getAccessibleProject(actor, projectId);
    const imports = await this.repository.listImportsByProject(project.id);
    return this.withSeverityCounts(imports);
  }

  async getImport(actor: Actor, importId: string): Promise<CodeScanImportResponseDTO> {
    return (await this.withSeverityCounts([await this.getAccessibleImport(actor, importId)]))[0];
  }

  /** Achados da importação, do mais grave ao menos grave, cada um com a sua pré-triagem. */
  async listFindings(actor: Actor, importId: string): Promise<CodeFindingResponseDTO[]> {
    const imp = await this.getAccessibleImport(actor, importId);
    const findings = await this.repository.listFindingsByImport(imp.id);
    const promotions = await this.promotionsByFingerprint(imp.projectId, findings.map((f) => f.fingerprint));
    const fontes = await this.signalSources(imp.projectId, findings);

    return findings
      .map((f) => toFindingResponse(f, preTriar(f, fontes), promotions.get(f.fingerprint)))
      .sort(
        (a, b) =>
          CODE_SEVERITY_ORDER[a.severity] - CODE_SEVERITY_ORDER[b.severity] ||
          (a.filePath ?? a.packageName ?? "").localeCompare(b.filePath ?? b.packageName ?? "") ||
          (a.startLine ?? 0) - (b.startLine ?? 0),
      );
  }

  /**
   * Tudo que o PDF da importação precisa numa chamada (como o /report/data do
   * DAST): cabeçalho, achados com triagem e o que sumiu desde a anterior. O
   * recorte do que entra no PDF (ex.: falsos-positivos só contados) é decisão
   * de apresentação e fica no gerador do PDF, não aqui.
   */
  async getReportData(actor: Actor, importId: string): Promise<{
    import: CodeScanImportResponseDTO;
    findings: CodeFindingResponseDTO[];
    resolved: CodeComparisonEntry[];
    generatedAt: string;
  }> {
    const findings = await this.listFindings(actor, importId);
    const comparison = await this.compare(actor, importId);
    return { import: comparison.headImport, findings, resolved: comparison.resolved, generatedAt: new Date().toISOString() };
  }

  // ==========================================================================
  // 2. Triagem
  // ==========================================================================

  async triage(actor: Actor, findingId: string, dto: CodeTriageDTO): Promise<CodeFindingResponseDTO> {
    if (!dto.triageStatus) throw new Error("MISSING_TRIAGE_STATUS");
    if (!TRIAGE_STATUSES.includes(dto.triageStatus)) throw new Error("INVALID_TRIAGE_STATUS");
    const note = typeof dto.note === "string" ? dto.note.trim() : "";
    if (note.length > 2000) throw new Error("INVALID_TRIAGE_NOTE");

    const finding = await this.getAccessibleFinding(actor, findingId);
    const updated = await this.repository.updateTriage(finding.id, {
      triageStatus: dto.triageStatus,
      triageNote: note.length > 0 ? note : null,
      triagedById: actor.userId,
      triagedAt: new Date(),
    });

    await this.auditLogRepository.create({
      actorId: actor.userId,
      companyId: finding.companyId,
      entityType: "CodeFinding",
      entityId: finding.id,
      action: "STATUS_CHANGE",
      diffJson: JSON.stringify({ from: finding.triageStatus, to: dto.triageStatus }),
    });

    const promotions = await this.promotionsByFingerprint(updated.projectId, [updated.fingerprint]);
    const fontes = await this.signalSources(updated.projectId, [updated]);
    return toFindingResponse(updated, preTriar(updated, fontes), promotions.get(updated.fingerprint));
  }

  /**
   * Aceita, de uma vez, as sugestões de falso-positivo por contexto (teste,
   * fixture, documentação, artefato gerado, script) dos achados ainda NEW da
   * importação. É uma decisão humana em lote — quem clicou fica como autor de
   * cada triagem e a nota diz de onde ela veio. `contextos` restringe a quais
   * contextos aceitar; vazio = todos os sugeridos.
   */
  async acceptSuggestions(actor: Actor, importId: string, contextos?: unknown): Promise<{ accepted: number; byContext: Partial<Record<CodeContext, number>> }> {
    const imp = await this.getAccessibleImport(actor, importId);
    const validos: CodeContext[] = ["TESTE", "FIXTURE", "DOCUMENTACAO", "GERADO", "SCRIPT"];
    let filtro: CodeContext[] | null = null;
    if (contextos !== undefined) {
      if (!Array.isArray(contextos) || contextos.some((c) => !validos.includes(c as CodeContext))) throw new Error("INVALID_CONTEXTS");
      filtro = contextos as CodeContext[];
    }

    const findings = await this.repository.listFindingsByImport(imp.id);
    const fontes = await this.signalSources(imp.projectId, findings);
    const porContexto = new Map<CodeContext, string[]>();
    for (const f of findings) {
      const pt = preTriar(f, fontes);
      if (pt.sugestao?.tipo !== "FALSO_POSITIVO") continue;
      if (filtro && !filtro.includes(pt.contexto)) continue;
      porContexto.set(pt.contexto, [...(porContexto.get(pt.contexto) ?? []), f.id]);
    }
    if (porContexto.size === 0) return { accepted: 0, byContext: {} };

    const accepted = await this.repository.triageMany(
      imp.id,
      [...porContexto].map(([contexto, ids]) => ({ ids, triageNote: notaDaSugestaoAceita(contexto) })),
      { triageStatus: "FALSE_POSITIVE", triagedById: actor.userId, triagedAt: new Date() },
    );
    const byContext = Object.fromEntries([...porContexto].map(([c, ids]) => [c, ids.length])) as Partial<Record<CodeContext, number>>;

    // Uma entrada por lote (não 150): o diff diz quantos, de que contextos e quais ids.
    await this.auditLogRepository.create({
      actorId: actor.userId,
      companyId: imp.companyId,
      entityType: "CodeScanImport",
      entityId: imp.id,
      action: "STATUS_CHANGE",
      diffJson: JSON.stringify({ acceptedSuggestions: accepted, to: "FALSE_POSITIVE", byContext, findingIds: [...porContexto.values()].flat() }),
    });
    return { accepted, byContext };
  }

  // ==========================================================================
  // 3. Promoção
  // ==========================================================================

  async getPromotionDraft(
    actor: Actor,
    findingId: string,
  ): Promise<Omit<CodePromotionDraft, "cvssVectorSource"> & { cvssVectorSource: CodePromotionDraft["cvssVectorSource"] | "NVD"; alreadyPromotedTo: string | null; sinais: CodeSignal[] }> {
    const finding = await this.getAccessibleFinding(actor, findingId);
    const imp = await this.repository.findImportById(finding.importId);
    const fontes = await this.signalSources(finding.projectId, [finding]);
    const advisory = finding.advisoryId ? fontes.advisories.get(finding.advisoryId.toUpperCase()) : undefined;
    // Sem vetor no relatório, o do NVD (via Threat Intel) é melhor ponto de partida que a faixa de severidade.
    // Continua sendo sugestão: o humano revisa antes de promover (RN10).
    const vetorNvd = !finding.cvssVector && advisory?.cvssVector ? advisory.cvssVector : null;
    const draft = buildCodePromotionDraft(
      { ...(finding as Parameters<typeof buildCodePromotionDraft>[0]), cvssVector: finding.cvssVector ?? vetorNvd },
      { toolName: imp?.toolName ?? "ferramenta", fileName: imp?.fileName ?? "relatório" },
      owaspCategoryForCwe,
      (vector) => {
        try {
          calculateCvss(vector);
          return true;
        } catch {
          return false;
        }
      },
    );
    const promotion = await this.existingPromotion(finding);
    const sinais = preTriar(finding, fontes).sinais;
    // Os sinais vão para a descrição: quem ler a Vulnerability depois sabe por que ela foi priorizada.
    const description = sinais.length > 0 ? `${draft.description}\n\n--- Sinais de outras fontes ---\n${sinais.map((s) => `• ${s.detalhe}`).join("\n")}` : draft.description;
    return {
      ...draft,
      description,
      cvssVectorSource: vetorNvd && draft.cvssVectorSource === "TOOL" ? "NVD" : draft.cvssVectorSource,
      alreadyPromotedTo: promotion?.id ?? null,
      sinais,
    };
  }

  async promote(actor: Actor, findingId: string, dto: CodePromoteDTO): Promise<Vulnerability> {
    const finding = await this.getAccessibleFinding(actor, findingId);

    // Dedup ENTRE importações: o mesmo fingerprint já promovido a partir de
    // uma importação anterior do projeto também conta (o UNIQUE do banco só
    // cobre o mesmo CodeFinding).
    if (await this.existingPromotion(finding)) throw new Error("FINDING_ALREADY_PROMOTED");

    if (!dto.title?.trim()) throw new Error("MISSING_TITLE");
    if (!dto.description?.trim()) throw new Error("MISSING_DESCRIPTION");
    if (!dto.owaspCategory?.trim()) throw new Error("MISSING_OWASP_CATEGORY");
    if (!/^A(0[1-9]|10)$/.test(dto.owaspCategory.trim())) throw new Error("INVALID_OWASP_CATEGORY");
    if (!dto.cvssVector?.trim()) throw new Error("MISSING_CVSS_VECTOR");

    const project = await this.projectRepository.findById(finding.projectId);
    if (!project) throw new Error("PROJECT_NOT_FOUND");

    // RN10: o score sai do vetor que o humano confirmou na tela.
    const { score, severity } = calculateCvss(dto.cvssVector.trim());

    // SLA começa na PROMOÇÃO — antes da triagem humana não era finding do produto.
    const agora = new Date();
    const politica = await this.slaPolicyService.resolveFor(project.companyId);
    const ciclo = computeSlaCycle(agora, politica.window, severity);

    const application = await this.applicationRepository.findById(project.applicationId);
    const vrs = application
      ? calcularVrs(
          {
            cvssScore: score,
            criticality: application.criticality,
            environment: application.environment,
            internetFacing: application.internetFacing,
            dataSensitivity: application.dataSensitivity,
          },
          agora,
        )
      : null;

    const sourceType = finding.category === "SCA" ? "SCA_IMPORT" : "SAST_IMPORT";
    let created: Vulnerability;
    try {
      created = await this.vulnerabilityRepository.create({
        projectId: project.id,
        applicationId: project.applicationId, // RN09
        companyId: project.companyId, // RN09
        createdBy: actor.userId,
        title: dto.title.trim().slice(0, 191),
        description: dto.description.trim(),
        owaspCategory: dto.owaspCategory.trim(),
        cvssVector: dto.cvssVector.trim(),
        cvssScore: score,
        severityCalculated: severity,
        severityFinal: severity,
        impact: dto.impact?.trim() || undefined,
        recommendation: dto.recommendation?.trim() || undefined,
        sourceType,
        sourceCodeFindingId: finding.id,
        createdAt: agora,
        slaStartedAt: ciclo?.slaStartedAt ?? null,
        slaDueAt: ciclo?.slaDueAt ?? null,
        slaDueSoonAt: ciclo?.slaDueSoonAt ?? null,
        slaPolicyId: ciclo ? politica.policyId : null,
        vrsScore: vrs?.score ?? null,
        vrsFactors: vrs ? JSON.stringify(vrs.breakdown) : null,
        vrsComputedAt: agora,
      });
    } catch (error) {
      // Dois cliques simultâneos: o segundo bate no UNIQUE — mesmo 409 do caminho normal.
      if ((error as { code?: string }).code === "P2002") throw new Error("FINDING_ALREADY_PROMOTED");
      throw error;
    }

    // Promover afirma que o achado é real; só sobrescreve a triagem se ela não dizia nada.
    if (finding.triageStatus === "NEW") {
      await this.repository.updateTriage(finding.id, {
        triageStatus: "CONFIRMED",
        triageNote: finding.triageNote,
        triagedById: actor.userId,
        triagedAt: new Date(),
      });
    }

    await this.auditLogRepository.create({
      actorId: actor.userId,
      companyId: created.companyId,
      entityType: "Vulnerability",
      entityId: created.id,
      action: "CREATE",
      diffJson: JSON.stringify({
        title: created.title,
        severity: created.severityFinal,
        sourceType,
        sourceCodeFindingId: finding.id,
        importId: finding.importId,
      }),
    });

    return created;
  }

  // ==========================================================================
  // 4. Comparação com a importação anterior
  // ==========================================================================

  async compare(actor: Actor, importId: string): Promise<CodeImportComparison> {
    const head = await this.getAccessibleImport(actor, importId);
    const base = head.previousImportId ? await this.repository.findImportById(head.previousImportId) : null;

    const [headFindings, baseFindings] = await Promise.all([
      this.repository.findSummariesByImport(head.id),
      base ? this.repository.findSummariesByImport(base.id) : Promise.resolve([]),
    ]);
    const promotions = await this.promotionsByFingerprint(head.projectId, [
      ...headFindings.map((f) => f.fingerprint),
      ...baseFindings.map((f) => f.fingerprint),
    ]);

    const toEntry = (f: (typeof headFindings)[number]): CodeComparisonEntry => ({
      fingerprint: f.fingerprint,
      title: f.title,
      severity: f.severity as CodeSeverity,
      category: f.category,
      location: f.filePath
        ? `${f.filePath}${f.startLine ? `:${f.startLine}` : ""}`
        : f.packageName
          ? `${f.packageName}${f.packageVersion ? `@${f.packageVersion}` : ""}`
          : null,
      promotedVulnerability: promotions.get(f.fingerprint) ?? null,
    });

    const headSet = new Set(headFindings.map((f) => f.fingerprint));
    const baseSet = new Set(baseFindings.map((f) => f.fingerprint));
    const bySeverity = (a: CodeComparisonEntry, b: CodeComparisonEntry) => CODE_SEVERITY_ORDER[a.severity] - CODE_SEVERITY_ORDER[b.severity];
    const headEntries = headFindings.map(toEntry);

    return {
      headImport: (await this.withSeverityCounts([head]))[0],
      baseImport: base ? (await this.withSeverityCounts([base]))[0] : null,
      introduced: headEntries.filter((e) => !baseSet.has(e.fingerprint)).sort(bySeverity),
      persisted: headEntries.filter((e) => baseSet.has(e.fingerprint)).sort(bySeverity),
      resolved: baseFindings.filter((f) => !headSet.has(f.fingerprint)).map(toEntry).sort(bySeverity),
      reopenCandidates: (await this.reopenCandidates(head, headEntries)).sort(bySeverity),
    };
  }

  private async reopenCandidates(head: CodeScanImportWithUploader, entries: CodeComparisonEntry[]): Promise<CodeComparisonEntry[]> {
    const corrigidas = entries.filter((e) => e.promotedVulnerability?.status === "FIXED");
    if (corrigidas.length === 0) return [];
    const latest = await this.repository.findLatestComparable(head.projectId, head.format, head.toolName);
    if (latest?.id !== head.id) return [];
    const fixedAt = await this.auditLogRepository.findLastFixedAtByEntityIds([...new Set(corrigidas.map((e) => e.promotedVulnerability!.id))]);
    // Sem → FIXED na trilha não há como provar a ordem: não sugere.
    return corrigidas.filter((e) => {
      const quando = fixedAt.get(e.promotedVulnerability!.id);
      return quando !== undefined && quando < head.createdAt;
    });
  }

  // ==========================================================================
  // Privados
  // ==========================================================================

  /** ADMIN vê todos; PENTESTER só projeto de que é membro; CLIENT nunca (a rota já barra). */
  private async getAccessibleProject(actor: Actor, projectId: string): Promise<Project> {
    const project = await this.projectRepository.findById(projectId);
    if (!project) throw new Error("PROJECT_NOT_FOUND");
    if (actor.role === "ADMIN") return project;
    if (actor.role !== "PENTESTER") throw new Error("FORBIDDEN");
    const membership = await this.projectMemberRepository.findOne(project.id, actor.userId);
    if (!membership) throw new Error("FORBIDDEN");
    return project;
  }

  private async getAccessibleImport(actor: Actor, importId: string) {
    const imp = await this.repository.findImportById(importId);
    if (!imp) throw new Error("IMPORT_NOT_FOUND");
    await this.getAccessibleProject(actor, imp.projectId);
    return imp;
  }

  private async getAccessibleFinding(actor: Actor, findingId: string): Promise<CodeFindingWithRelations> {
    const finding = await this.repository.findFindingById(findingId);
    if (!finding) throw new Error("FINDING_NOT_FOUND");
    await this.getAccessibleProject(actor, finding.projectId);
    return finding;
  }

  private async withSeverityCounts(imports: CodeScanImportWithUploader[]): Promise<CodeScanImportResponseDTO[]> {
    const rows = await this.repository.countSeverities(imports.map((i) => i.id));
    const byImport = new Map<string, Record<CodeSeverity, number>>();
    for (const r of rows) {
      const counts = byImport.get(r.importId) ?? emptySeverityCounts();
      if (r.severity in counts) counts[r.severity as CodeSeverity] = r.count;
      byImport.set(r.importId, counts);
    }
    return imports.map((i) => toImportResponse(i, byImport.get(i.id)));
  }

  /**
   * Dados de outras fontes que a pré-triagem cruza: advisories do Threat Intel
   * (KEV/EPSS, globais) e Vulnerabilities DAST da MESMA aplicação do projeto.
   * Duas consultas por chamada, não por achado.
   */
  private async signalSources(projectId: string, findings: Array<{ advisoryId: string | null; cweId: string | null }>): Promise<SignalSources> {
    const project = await this.projectRepository.findById(projectId);
    if (!project) return { advisories: new Map(), dastPorCwe: new Map() };
    const advisoryIds = findings.flatMap((f) => (f.advisoryId ? [f.advisoryId] : []));
    const temCwe = findings.some((f) => f.cweId);
    const [advisories, dast] = await Promise.all([
      this.repository.findAdvisorySignals(project.companyId, advisoryIds),
      temCwe ? this.repository.findDastConfirmedByApplication(project.applicationId, project.id) : Promise.resolve([]),
    ]);
    const dastPorCwe = new Map<string, DastConfirmadoInput[]>();
    for (const d of dast) {
      // CWE do DAST vem como "89" ou "CWE-89"; o do achado de código, como "89".
      const cwe = d.cweId.replace(/^CWE-/i, "");
      dastPorCwe.set(cwe, [...(dastPorCwe.get(cwe) ?? []), { ...d, cweId: cwe }]);
    }
    return { advisories, dastPorCwe };
  }

  private async promotionsByFingerprint(projectId: string, fingerprints: string[]): Promise<Map<string, PromotedVulnerabilityRef>> {
    const rows = await this.repository.findPromotionsByFingerprints(projectId, [...new Set(fingerprints)]);
    return new Map(rows.map((r) => [r.fingerprint, r.vulnerability]));
  }

  private async existingPromotion(finding: CodeFindingWithRelations): Promise<PromotedVulnerabilityRef | null> {
    if (finding.promotedVulnerability) return finding.promotedVulnerability;
    const promotions = await this.promotionsByFingerprint(finding.projectId, [finding.fingerprint]);
    return promotions.get(finding.fingerprint) ?? null;
  }
}
