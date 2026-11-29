/**
 * project-ingest-token.service.ts
 *
 * O QUE FAZ
 * Tokens por projeto para a CI enviar SARIF/CycloneDX sem sessão (CODE-FUT-01).
 *
 * REGRAS (decisão do Rafael em 2026-11-28)
 * - Só ADMIN cria, lista e revoga.
 * - O valor aparece UMA vez, na criação; o banco guarda só o SHA-256.
 * - Todo token expira (1 a 365 dias, padrão 90).
 * - Na ingestão, o ator é o ADMIN que criou o token, reconferido no banco a cada
 *   uso, e o projeto vem do TOKEN, nunca do corpo da requisição (SEC2).
 * - Qualquer falha de autenticação devolve o MESMO erro (INVALID_TOKEN): quem
 *   chama não descobre se o token existe, expirou ou foi revogado.
 *
 * POR QUE SHA-256 E NÃO BCRYPT
 * O token tem 256 bits aleatórios: não há dicionário a atacar, e o hash rápido
 * permite buscar pelo índice único em vez de comparar com todos.
 */

import { createHash, randomBytes } from "node:crypto";
import type { ProjectRepository } from "../repositories/project.repository";
import type { AuditLogRepository } from "../repositories/audit-log.repository";
import type { ProjectIngestTokenRepository, TokenDeIngestaoComProjeto } from "../repositories/project-ingest-token.repository";
import type { JwtPayload } from "../utils/jwt.util";

const PREFIXO = "vit_";
const VALIDADE_PADRAO_DIAS = 90;
const VALIDADE_MAXIMA_DIAS = 365;
const DIA_MS = 24 * 60 * 60 * 1000;

export interface TokenDeIngestaoDTO {
  id: string;
  projectId: string;
  projectName: string;
  name: string;
  tokenPrefix: string;
  expiresAt: string;
  revokedAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
  /** Derivado na leitura: ACTIVE | EXPIRED | REVOKED. */
  state: "ACTIVE" | "EXPIRED" | "REVOKED";
}

export interface IngestaoAutenticada {
  actor: JwtPayload;
  projectId: string;
}

export function hashDoToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function paraDTO(t: TokenDeIngestaoComProjeto, agora: Date): TokenDeIngestaoDTO {
  return {
    id: t.id,
    projectId: t.projectId,
    projectName: t.project.name,
    name: t.name,
    tokenPrefix: t.tokenPrefix,
    expiresAt: t.expiresAt.toISOString(),
    revokedAt: t.revokedAt?.toISOString() ?? null,
    lastUsedAt: t.lastUsedAt?.toISOString() ?? null,
    createdAt: t.createdAt.toISOString(),
    state: t.revokedAt ? "REVOKED" : t.expiresAt <= agora ? "EXPIRED" : "ACTIVE",
  };
}

export class ProjectIngestTokenService {
  constructor(
    private readonly repository: ProjectIngestTokenRepository,
    private readonly projectRepository: ProjectRepository,
    private readonly auditLogRepository: AuditLogRepository,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  async criar(actor: JwtPayload, corpo: unknown): Promise<TokenDeIngestaoDTO & { token: string }> {
    this.somenteAdmin(actor);
    const entrada = (corpo ?? {}) as Record<string, unknown>;

    if (typeof entrada.projectId !== "string" || !entrada.projectId) throw new Error("MISSING_PROJECT_ID");
    if (typeof entrada.name !== "string" || !entrada.name.trim()) throw new Error("MISSING_NAME");
    const name = entrada.name.trim();
    if (name.length > 100) throw new Error("INVALID_NAME");
    const dias = entrada.expiresInDays === undefined ? VALIDADE_PADRAO_DIAS : entrada.expiresInDays;
    if (typeof dias !== "number" || !Number.isInteger(dias) || dias < 1 || dias > VALIDADE_MAXIMA_DIAS) {
      throw new Error("INVALID_EXPIRES_IN_DAYS");
    }

    const project = await this.projectRepository.findById(entrada.projectId);
    if (!project) throw new Error("PROJECT_NOT_FOUND");

    const token = PREFIXO + randomBytes(32).toString("base64url");
    const agora = this.agora();
    const criado = await this.repository.criar({
      projectId: project.id,
      companyId: project.companyId, // herdado do Project (SEC2)
      name,
      tokenPrefix: token.slice(0, 12),
      tokenHash: hashDoToken(token),
      createdById: actor.userId,
      expiresAt: new Date(agora.getTime() + dias * DIA_MS),
    });

    await this.auditLogRepository.create({
      actorId: actor.userId,
      companyId: project.companyId,
      entityType: "ProjectIngestToken",
      entityId: criado.id,
      action: "CREATE",
      // Nunca o token nem o hash na trilha.
      diffJson: JSON.stringify({ projectId: project.id, name, expiresInDays: dias }),
    });

    return { ...paraDTO(criado, agora), token };
  }

  async listar(actor: JwtPayload, projectId?: string): Promise<TokenDeIngestaoDTO[]> {
    this.somenteAdmin(actor);
    const agora = this.agora();
    return (await this.repository.listar(projectId)).map((t) => paraDTO(t, agora));
  }

  async revogar(actor: JwtPayload, id: string): Promise<TokenDeIngestaoDTO> {
    this.somenteAdmin(actor);
    const atual = await this.repository.buscarPorId(id);
    if (!atual) throw new Error("TOKEN_NOT_FOUND");
    const agora = this.agora();
    // Revogar de novo não muda a data original: idempotente.
    if (atual.revokedAt) return paraDTO(atual, agora);

    const revogado = await this.repository.revogar(id, agora);
    await this.auditLogRepository.create({
      actorId: actor.userId,
      companyId: atual.companyId,
      entityType: "ProjectIngestToken",
      entityId: id,
      action: "REVOKE",
      diffJson: JSON.stringify({ projectId: atual.projectId }),
    });
    return paraDTO(revogado, agora);
  }

  /** Valida o token da CI. Toda falha vira INVALID_TOKEN (sem oráculo). */
  async autenticar(token: string | undefined): Promise<IngestaoAutenticada> {
    if (!token || !token.startsWith(PREFIXO) || token.length > 200) throw new Error("INVALID_TOKEN");
    const registro = await this.repository.buscarPorHash(hashDoToken(token));
    const agora = this.agora();
    if (!registro || registro.revokedAt || registro.expiresAt <= agora) throw new Error("INVALID_TOKEN");
    if ((await this.repository.papelDoUsuario(registro.createdById)) !== "ADMIN") throw new Error("INVALID_TOKEN");

    await this.repository.registrarUso(registro.id, agora);
    return { actor: { userId: registro.createdById, role: "ADMIN" }, projectId: registro.projectId };
  }

  private somenteAdmin(actor: JwtPayload): void {
    if (actor.role !== "ADMIN") throw new Error("FORBIDDEN");
  }
}
