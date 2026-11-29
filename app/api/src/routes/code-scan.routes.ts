// app/api/src/routes/code-scan.routes.ts
//
// Importações SAST/SCA (ADR-052). Autenticação + requireRole("PENTESTER",
// "ADMIN") no router inteiro: CLIENT não vê achado de ferramenta não triado.
// Ownership por projeto (PENTESTER só nos projetos de que é membro) mora no
// service — ver code-scan.service.ts.

import { Router } from "express";
import { makeCodeScanController } from "../factories/code-scan.factory";
import { makeProjectIngestTokenController, makeProjectIngestTokenService } from "../factories/project-ingest-token.factory";
import { makeIngestTokenMiddleware } from "../middlewares/ingest-token.middleware";
import {
  authRateLimitMiddleware,
  endpointRateLimitMiddleware,
  ingestIpRateLimitMiddleware,
} from "../middlewares/rate-limit.middleware";
import { requireRole } from "../middlewares/require-role.middleware";
import { uploadSingleFile } from "../middlewares/upload.middleware";

const router = Router();
const controller = makeCodeScanController();
const tokenController = makeProjectIngestTokenController();

// CODE-FUT-01 — ingestão pela CI, SEM sessão: vem ANTES do `router.use` de
// autenticação. Limite por IP antes de olhar o token; depois o mesmo
// "expensive" e o mesmo upload da importação manual.
router.post(
  "/ingest",
  ingestIpRateLimitMiddleware,
  makeIngestTokenMiddleware(makeProjectIngestTokenService()),
  endpointRateLimitMiddleware("expensive"),
  uploadSingleFile,
  (req, res) => controller.ingest(req, res),
);

router.use(authRateLimitMiddleware, requireRole("PENTESTER", "ADMIN"));

// Importar lê e grava até milhares de linhas: entra na política "expensive".
router.post("/", endpointRateLimitMiddleware("expensive"), uploadSingleFile, (req, res) => controller.importReport(req, res));
router.get("/", (req, res) => controller.listImports(req, res));

// CODE-FUT-01 — gestão dos tokens, só ADMIN. Literal, então ANTES de "/:id".
router.get("/ingest-tokens", requireRole("ADMIN"), (req, res) => tokenController.list(req, res));
router.post("/ingest-tokens", requireRole("ADMIN"), (req, res) => tokenController.create(req, res));
router.post("/ingest-tokens/:id/revoke", requireRole("ADMIN"), (req, res) => tokenController.revoke(req, res));

// ⚠️ "/findings/..." é literal no primeiro segmento e vem ANTES de "/:id".
router.patch("/findings/:findingId/triage", (req, res) => controller.triage(req, res));
router.get("/findings/:findingId/promotion-draft", (req, res) => controller.getPromotionDraft(req, res));
router.post("/findings/:findingId/promote", (req, res) => controller.promote(req, res));

router.get("/:id", (req, res) => controller.getImport(req, res));
router.get("/:id/findings", (req, res) => controller.listFindings(req, res));
router.get("/:id/compare", (req, res) => controller.compare(req, res));
// Aceita em lote as sugestões de falso-positivo por contexto (teste, docs, gerado...) da pré-triagem.
router.post("/:id/accept-suggestions", (req, res) => controller.acceptSuggestions(req, res));
router.get("/:id/report/data", endpointRateLimitMiddleware("report"), (req, res) => controller.getReportData(req, res));

export { router as codeScanRoutes };
