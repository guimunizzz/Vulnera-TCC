// app/api/src/factories/project-ingest-token.factory.ts
//
// FACTORY METHOD dos tokens de ingestão pela CI (CODE-FUT-01): monta
// Repository -> Service -> Controller num único ponto, como o resto do produto.

import { prisma } from "../database/prisma.database";
import { ProjectIngestTokenRepository } from "../repositories/project-ingest-token.repository";
import { ProjectRepository } from "../repositories/project.repository";
import { AuditLogRepository } from "../repositories/audit-log.repository";
import { ProjectIngestTokenService } from "../services/project-ingest-token.service";
import { ProjectIngestTokenController } from "../controllers/project-ingest-token.controller";

export function makeProjectIngestTokenService(): ProjectIngestTokenService {
  return new ProjectIngestTokenService(
    new ProjectIngestTokenRepository(prisma),
    new ProjectRepository(prisma),
    new AuditLogRepository(prisma),
  );
}

export function makeProjectIngestTokenController(): ProjectIngestTokenController {
  return new ProjectIngestTokenController(makeProjectIngestTokenService());
}
