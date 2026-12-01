/**
 * dast-fix-verification.service.ts
 *
 * O QUE FAZ (F5 — rescan DAST de verificação, mesma regra do FILA-FUT-01)
 * Quando um scan DAST **REAL** termina COMPLETED, cada vulnerabilidade FIXED
 * promovida de um scan anterior do MESMO alvo e da MESMA empresa é conferida:
 *
 *  - o fingerprint do achado de origem NÃO aparece no scan novo, e o último
 *    → FIXED da trilha é anterior ao início do scan → "correção verificada";
 *  - o fingerprint VOLTOU e a vulnerabilidade estava verificada → a marca sai.
 *
 * Só marca e avisa: FIXED → CLOSED continua decisão humana. Scan SIMULADO
 * nunca verifica nada (os achados dele são de demonstração, não prova).
 * Erros ficam no log: verificar é consequência do scan, não pode desfazê-lo.
 */

import type { AuditLogRepository } from "../repositories/audit-log.repository";
import type { VulnerabilityRepository } from "../repositories/vulnerability.repository";
import type { NotificationRepository } from "../repositories/notification.repository";
import type { SlaMonitorRepository } from "../repositories/sla-monitor.repository";
import type { DastFixVerificationRepository, VulnerabilidadeCorrigidaDast } from "../repositories/dast-fix-verification.repository";
import { linkDoAchado } from "../utils/sla-monitor.util";

export interface ResultadoDaVerificacaoDast {
  verificadas: number;
  desfeitas: number;
}

export class DastFixVerificationService {
  constructor(
    private readonly repository: DastFixVerificationRepository,
    private readonly vulnerabilityRepository: Pick<VulnerabilityRepository, "marcarCorrecoesVerificadasPorDast" | "desfazerVerificacoes">,
    private readonly auditLogRepository: Pick<AuditLogRepository, "create" | "findLastFixedAtByEntityIds">,
    private readonly avisos?: { notificacoes: Pick<NotificationRepository, "criarVarias">; destinatarios: Pick<SlaMonitorRepository, "destinatariosDoAchado"> },
  ) {}

  async verificar(scanId: string): Promise<ResultadoDaVerificacaoDast> {
    const nada = { verificadas: 0, desfeitas: 0 };
    const scan = await this.repository.scan(scanId);
    // Sem empresa (scan legado) não há como garantir o isolamento: não verifica.
    // Sem aplicação o scan não está vinculado a quem pode agir sobre os findings: não verifica.
    if (!scan || scan.status !== "COMPLETED" || scan.simulated || !scan.companyId || !scan.applicationId) return nada;

    const corrigidas = await this.repository.corrigidasDoAlvo(scan.companyId, scan.applicationId, scan.targetUrl, scan.id);
    if (corrigidas.length === 0) return nada;
    const encontrados = await this.repository.fingerprintsDoScan(scan.id);
    const inicio = scan.startedAt ?? scan.createdAt;

    const desfazer = unicas(corrigidas.filter((c) => encontrados.has(c.fingerprint) && c.fixVerifiedAt));
    const candidatas = unicas(corrigidas.filter((c) => !encontrados.has(c.fingerprint) && !c.fixVerifiedAt));
    const fixedAt = await this.auditLogRepository.findLastFixedAtByEntityIds(candidatas.map((c) => c.id));
    // Sem → FIXED na trilha, ou corrigida depois de o scan começar: o scan não prova a correção.
    const confirmar = candidatas.filter((c) => {
      const quando = fixedAt.get(c.id);
      return quando !== undefined && quando < inicio;
    });

    const agora = scan.finishedAt ?? new Date();
    await this.vulnerabilityRepository.marcarCorrecoesVerificadasPorDast(confirmar.map((v) => v.id), scan.id, agora);
    await this.vulnerabilityRepository.desfazerVerificacoes(desfazer.map((v) => v.id));

    for (const [lista, acao] of [
      [confirmar, "FIX_VERIFIED"],
      [desfazer, "FIX_UNVERIFIED"],
    ] as const) {
      for (const v of lista) {
        await this.auditLogRepository.create({
          actorId: scan.requestedById,
          companyId: v.companyId,
          entityType: "Vulnerability",
          entityId: v.id,
          action: acao,
          diffJson: JSON.stringify({ dastScanId: scan.id, targetUrl: scan.targetUrl }),
        });
      }
    }

    if (this.avisos && confirmar.length > 0) {
      const porProjeto = new Map<string, VulnerabilidadeCorrigidaDast[]>();
      for (const v of confirmar) porProjeto.set(v.projectId, [...(porProjeto.get(v.projectId) ?? []), v]);
      for (const [projectId, lista] of porProjeto) {
        const destinatarios = (await this.avisos.destinatarios.destinatariosDoAchado(scan.companyId, projectId)).filter((id) => id !== scan.requestedById);
        await this.avisos.notificacoes.criarVarias(
          destinatarios.flatMap((userId) =>
            lista.map((v) => ({
              userId,
              category: "FIX_VERIFIED",
              title: "Correção verificada",
              message: `"${v.title}" não aparece mais no scan DAST de ${scan.targetUrl}. A correção está confirmada e pode ser fechada.`,
              link: linkDoAchado(v.id),
            })),
          ),
        );
      }
    }
    return { verificadas: confirmar.length, desfeitas: desfazer.length };
  }
}

/** Uma vulnerabilidade por id (o mesmo achado não se repete, mas a lista vem do banco). */
function unicas(lista: VulnerabilidadeCorrigidaDast[]): VulnerabilidadeCorrigidaDast[] {
  return [...new Map(lista.map((v) => [v.id, v])).values()];
}
