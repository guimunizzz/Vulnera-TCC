/**
 * project-ingest-token.controller.ts
 *
 * HTTP dos tokens de ingestão pela CI (CODE-FUT-01): extrai a entrada, chama o
 * service e traduz os códigos de erro. Sem regra de negócio.
 */

import type { Request, Response } from "express";
import type { ProjectIngestTokenService } from "../services/project-ingest-token.service";

const STATUS_BY_ERROR: Record<string, number> = {
  MISSING_PROJECT_ID: 400,
  MISSING_NAME: 400,
  INVALID_NAME: 400,
  INVALID_EXPIRES_IN_DAYS: 400,
  FORBIDDEN: 403,
  PROJECT_NOT_FOUND: 404,
  TOKEN_NOT_FOUND: 404,
};

export class ProjectIngestTokenController {
  constructor(private readonly service: ProjectIngestTokenService) {}

  private fail(res: Response, where: string, error: unknown): Response {
    const message = error instanceof Error ? error.message : "";
    const status = STATUS_BY_ERROR[message];
    if (status) return res.status(status).json({ error: message });
    console.error(`ProjectIngestTokenController.${where}`, error);
    return res.status(500).json({ error: "INTERNAL_ERROR" });
  }

  async create(req: Request, res: Response): Promise<Response> {
    try {
      // `no-store`: a resposta carrega o token em claro, uma única vez.
      res.setHeader("Cache-Control", "no-store");
      return res.status(201).json(await this.service.criar(req.user!, req.body));
    } catch (error) {
      return this.fail(res, "create", error);
    }
  }

  async list(req: Request, res: Response): Promise<Response> {
    try {
      const projectId = typeof req.query.projectId === "string" ? req.query.projectId : undefined;
      return res.status(200).json(await this.service.listar(req.user!, projectId));
    } catch (error) {
      return this.fail(res, "list", error);
    }
  }

  async revoke(req: Request, res: Response): Promise<Response> {
    try {
      return res.status(200).json(await this.service.revogar(req.user!, req.params.id as string));
    } catch (error) {
      return this.fail(res, "revoke", error);
    }
  }
}
