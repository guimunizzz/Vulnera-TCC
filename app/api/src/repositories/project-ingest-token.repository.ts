/**
 * project-ingest-token.repository.ts
 *
 * Persistência dos tokens de ingestão pela CI (CODE-FUT-01). Só guarda o hash;
 * o valor do token nunca passa por aqui depois de gerado.
 */

import type { PrismaClient, ProjectIngestToken } from "@prisma/client";

export interface NovoTokenDeIngestao {
  projectId: string;
  companyId: string;
  name: string;
  tokenPrefix: string;
  tokenHash: string;
  createdById: string;
  expiresAt: Date;
}

export type TokenDeIngestaoComProjeto = ProjectIngestToken & { project: { name: string } };

export class ProjectIngestTokenRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async criar(dados: NovoTokenDeIngestao): Promise<TokenDeIngestaoComProjeto> {
    return this.prisma.projectIngestToken.create({ data: dados, include: { project: { select: { name: true } } } });
  }

  async listar(projectId?: string): Promise<TokenDeIngestaoComProjeto[]> {
    return this.prisma.projectIngestToken.findMany({
      where: projectId ? { projectId } : {},
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async buscarPorId(id: string): Promise<TokenDeIngestaoComProjeto | null> {
    return this.prisma.projectIngestToken.findUnique({ where: { id }, include: { project: { select: { name: true } } } });
  }

  async buscarPorHash(tokenHash: string): Promise<ProjectIngestToken | null> {
    return this.prisma.projectIngestToken.findUnique({ where: { tokenHash } });
  }

  async revogar(id: string, quando: Date): Promise<TokenDeIngestaoComProjeto> {
    return this.prisma.projectIngestToken.update({
      where: { id },
      data: { revokedAt: quando },
      include: { project: { select: { name: true } } },
    });
  }

  async registrarUso(id: string, quando: Date): Promise<void> {
    await this.prisma.projectIngestToken.update({ where: { id }, data: { lastUsedAt: quando } });
  }

  /** Papel atual do criador ativo, inclusive quando o token antecede a desativação. */
  async papelDoUsuario(userId: string): Promise<string | null> {
    const u = await this.prisma.user.findFirst({ where: { id: userId, deactivatedAt: null }, select: { role: true } });
    return u?.role ?? null;
  }
}
