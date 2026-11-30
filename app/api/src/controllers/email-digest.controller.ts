/**
 * email-digest.controller.ts — preferência do resumo por e-mail do PRÓPRIO
 * usuário (o id vem do token, nunca do corpo).
 */

import type { Request, Response } from "express";
import type { EmailDigestService } from "../services/email-digest.service";

export class EmailDigestController {
  constructor(private readonly service: EmailDigestService) {}

  async get(req: Request, res: Response): Promise<Response> {
    try {
      return res.json(await this.service.preferencia(req.user!.userId));
    } catch (error) {
      if (error instanceof Error && error.message === "USER_NOT_FOUND") return res.status(404).json({ error: "USER_NOT_FOUND" });
      console.error("EmailDigestController.get", error);
      return res.status(500).json({ error: "INTERNAL_ERROR" });
    }
  }

  async set(req: Request, res: Response): Promise<Response> {
    try {
      const enabled = (req.body as { enabled?: unknown } | undefined)?.enabled;
      if (typeof enabled !== "boolean") return res.status(400).json({ error: "INVALID_ENABLED" });
      return res.json(await this.service.definir(req.user!.userId, enabled));
    } catch (error) {
      console.error("EmailDigestController.set", error);
      return res.status(500).json({ error: "INTERNAL_ERROR" });
    }
  }
}
