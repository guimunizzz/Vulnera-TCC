// app/api/src/factories/email-digest.factory.ts
//
// FACTORY METHOD do resumo por e-mail (TI-FUT-02 + FILA-FUT-02). O transporte
// SMTP é lido só quando há e-mail a mandar: um ambiente sem SMTP configurado
// continua de pé (o sino funciona; o resumo vira um aviso no log).

import { prisma } from "../database/prisma.database";
import { readEmailConfig } from "../config/email.config";
import { SmtpEmailAdapter } from "../adapters/smtp-email.adapter";
import { EmailDigestRepository } from "../repositories/email-digest.repository";
import { EmailDigestService, type TransporteDoResumo } from "../services/email-digest.service";
import { EmailDigestController } from "../controllers/email-digest.controller";

let transporte: TransporteDoResumo | undefined;

function transporteSmtp(): TransporteDoResumo {
  if (transporte !== undefined) return transporte;
  try {
    const config = readEmailConfig();
    transporte = { sender: new SmtpEmailAdapter(config.smtp), publicWebUrl: config.publicWebUrl };
  } catch (error) {
    console.warn("Resumo por e-mail desligado neste ambiente:", error instanceof Error ? error.message : error);
    transporte = null;
  }
  return transporte;
}

export function makeEmailDigestService(): EmailDigestService {
  return new EmailDigestService(new EmailDigestRepository(prisma), transporteSmtp);
}

export function makeEmailDigestController(): EmailDigestController {
  return new EmailDigestController(makeEmailDigestService());
}
