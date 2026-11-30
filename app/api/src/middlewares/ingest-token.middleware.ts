/**
 * ingest-token.middleware.ts
 *
 * Autenticação da ingestão pela CI (CODE-FUT-01): troca o `Authorization:
 * Bearer vit_...` por um ator (o ADMIN que criou o token) e pelo projeto DO
 * TOKEN. É o equivalente do authMiddleware para essa única rota; a regra de
 * validade mora no service.
 */

import type { NextFunction, Request, Response } from "express";
import type { ProjectIngestTokenService } from "../services/project-ingest-token.service";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Locals {
      /** Projeto da ingestão, vindo do token — nunca do corpo (SEC2). */
      ingestProjectId?: string;
    }
  }
}

export function makeIngestTokenMiddleware(service: Pick<ProjectIngestTokenService, "autenticar">) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.header("Authorization");
    const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : undefined;
    service
      .autenticar(token)
      .then(({ actor, projectId }) => {
        req.user = actor;
        res.locals.ingestProjectId = projectId;
        next();
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.message === "INVALID_TOKEN") {
          res.status(401).json({ error: "INVALID_TOKEN" });
          return;
        }
        console.error("IngestTokenMiddleware", error);
        res.status(500).json({ error: "INTERNAL_ERROR" });
      });
  };
}
