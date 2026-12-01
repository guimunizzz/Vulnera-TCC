/**
 * dast-fix-verification.repository.ts
 *
 * Leituras da verificação de correção por rescan DAST (F5, mesma regra do
 * FILA-FUT-01): o scan concluído, os fingerprints que ele encontrou e as
 * vulnerabilidades FIXED promovidas de scans anteriores do MESMO alvo e da
 * MESMA empresa.
 */

import type { DastScan, PrismaClient } from "@prisma/client";

export interface VulnerabilidadeCorrigidaDast {
  id: string;
  title: string;
  companyId: string;
  projectId: string;
  fixVerifiedAt: Date | null;
  fingerprint: string;
}

export class DastFixVerificationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async scan(id: string): Promise<DastScan | null> {
    return this.prisma.dastScan.findUnique({ where: { id } });
  }

  async fingerprintsDoScan(scanId: string): Promise<Set<string>> {
    const linhas = await this.prisma.dastFinding.findMany({ where: { scanId }, select: { fingerprint: true } });
    return new Set(linhas.map((l) => l.fingerprint));
  }

  /** FIXED de origem DAST cujo achado veio de OUTRO scan do mesmo alvo, na mesma empresa (SEC4). */
  async corrigidasDoAlvo(companyId: string, applicationId: string, targetUrl: string, scanAtualId: string): Promise<VulnerabilidadeCorrigidaDast[]> {
    const linhas = await this.prisma.vulnerability.findMany({
      where: {
        status: "FIXED",
        sourceType: "DAST_IMPORT",
        companyId,
        applicationId,
        sourceDastFinding: { is: { scan: { targetUrl, companyId, applicationId, id: { not: scanAtualId } } } },
      },
      select: { id: true, title: true, companyId: true, projectId: true, fixVerifiedAt: true, sourceDastFinding: { select: { fingerprint: true } } },
    });
    return linhas.flatMap(({ sourceDastFinding, ...v }) => (sourceDastFinding ? [{ ...v, fingerprint: sourceDastFinding.fingerprint }] : []));
  }
}
