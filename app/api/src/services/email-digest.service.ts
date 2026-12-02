/**
 * email-digest.service.ts
 *
 * O QUE FAZ
 * Resumo por e-mail opt-in (TI-FUT-02 + FILA-FUT-02). Os jobs que já avisam no
 * sino (monitor de SLA e sincronização da Threat Intel) entregam aqui as
 * notificações que acabaram de gravar; quem ativou o resumo recebe UM e-mail
 * por execução com a lista delas. Quem não ativou não recebe nada (padrão).
 *
 * POR QUE NÃO DERRUBA O JOB
 * O sino já foi gravado antes; o e-mail é um canal a mais. SMTP fora do ar,
 * configuração ausente ou endereço recusado só vira log, e o job segue.
 */

import type { EmailMessage, EmailSender } from "../models/email.model";
import type { NovaNotificacao } from "../repositories/notification.repository";
import type { EmailDigestRepository } from "../repositories/email-digest.repository";
import { emailParagraph, renderEmailLayout } from "../utils/email-layout.util";

export type OrigemDoResumo = "SLA" | "THREAT_INTEL";

/** Transporte e URL pública; `null` quando o SMTP não está configurado neste ambiente. */
export type TransporteDoResumo = { sender: EmailSender; publicWebUrl: string } | null;

export interface ResultadoDoResumo {
  enviados: number;
  falhas: number;
}

const ASSUNTO: Record<OrigemDoResumo, string> = {
  SLA: "prazos de SLA",
  THREAT_INTEL: "novas CVEs que afetam você",
};

/** Mais que isso no mesmo e-mail vira "e mais N no sino". */
export const MAX_ITENS_NO_EMAIL = 20;

function escapeHtml(valor: string): string {
  const entidades: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return valor.replace(/[&<>"']/gu, (c) => entidades[c] ?? c);
}

/** Só links internos viram absolutos; qualquer outra coisa é descartada. */
function linkAbsoluto(publicWebUrl: string, link: string | null): string | null {
  if (!link || !link.startsWith("/") || link.startsWith("//")) return null;
  return new URL(link, publicWebUrl).toString();
}

export function montarEmailDoResumo(
  para: { email: string; name: string },
  origem: OrigemDoResumo,
  itens: NovaNotificacao[],
  publicWebUrl: string,
): EmailMessage {
  const visiveis = itens.slice(0, MAX_ITENS_NO_EMAIL);
  const resto = itens.length - visiveis.length;
  const subject = `Vulnera — ${itens.length} ${itens.length === 1 ? "aviso" : "avisos"}: ${ASSUNTO[origem]}`;
  const linhas = visiveis.map((n) => ({ ...n, url: linkAbsoluto(publicWebUrl, n.link) }));
  const rodape = "Você recebe este resumo porque ativou o resumo por e-mail no sino de notificações do Vulnera. Para parar, desligue lá.";

  const text = [
    `Olá, ${para.name}.`,
    "",
    ...linhas.flatMap((n) => [`- ${n.title}: ${n.message}`, ...(n.url ? [`  ${n.url}`] : [])]),
    ...(resto > 0 ? ["", `E mais ${resto} no sino de notificações.`] : []),
    "",
    rodape,
  ].join("\n");

  const item = (n: (typeof linhas)[number]) => {
    const titulo = n.url
      ? `<a href="${escapeHtml(n.url)}" style="color:#6d28d9;text-decoration:none">${escapeHtml(n.title)}</a>`
      : escapeHtml(n.title);
    return `<tr><td style="padding:12px 0;border-top:1px solid #eee9f7;font-family:'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#3d3654"><strong style="color:#1b1530">${titulo}</strong><br>${escapeHtml(n.message)}</td></tr>`;
  };
  const html = renderEmailLayout({
    publicWebUrl,
    preheader: subject,
    title: `${itens.length} ${itens.length === 1 ? "aviso" : "avisos"}: ${ASSUNTO[origem]}`,
    bodyHtml: emailParagraph(`Olá, ${escapeHtml(para.name)}. Estes são os avisos novos:`)
      + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 14px">${linhas.map(item).join("")}</table>`
      + (resto > 0 ? emailParagraph(`E mais ${resto} no sino de notificações.`) : ""),
    cta: { label: "Abrir o Vulnera", href: new URL("/dashboard", publicWebUrl).toString() },
    footerHtml: escapeHtml(rodape),
  });

  return { to: para.email, subject, text, html };
}

export class EmailDigestService {
  constructor(
    private readonly repository: EmailDigestRepository,
    private readonly transporte: () => TransporteDoResumo,
  ) {}

  async preferencia(userId: string): Promise<{ enabled: boolean }> {
    const ativo = await this.repository.preferencia(userId);
    if (ativo === null) throw new Error("USER_NOT_FOUND");
    return { enabled: ativo };
  }

  async definir(userId: string, enabled: boolean): Promise<{ enabled: boolean }> {
    await this.repository.definir(userId, enabled);
    return { enabled };
  }

  /** Nunca lança: o resumo é um canal extra do job, não pode derrubá-lo. */
  async enviarResumo(origem: OrigemDoResumo, notificacoes: NovaNotificacao[]): Promise<ResultadoDoResumo> {
    const resultado: ResultadoDoResumo = { enviados: 0, falhas: 0 };
    try {
      if (notificacoes.length === 0) return resultado;
      const porPessoa = new Map<string, NovaNotificacao[]>();
      for (const n of notificacoes) porPessoa.set(n.userId, [...(porPessoa.get(n.userId) ?? []), n]);

      const destinatarios = await this.repository.destinatarios([...porPessoa.keys()]);
      if (destinatarios.length === 0) return resultado;

      const transporte = this.transporte();
      if (!transporte) {
        console.warn(`EmailDigestService: SMTP não configurado; resumo de ${origem} não enviado a ${destinatarios.length} pessoa(s).`);
        return resultado;
      }

      for (const d of destinatarios) {
        try {
          await transporte.sender.send(montarEmailDoResumo(d, origem, porPessoa.get(d.id) ?? [], transporte.publicWebUrl));
          resultado.enviados++;
        } catch (error) {
          resultado.falhas++;
          console.error("EmailDigestService.enviarResumo", error instanceof Error ? error.message : error);
        }
      }
    } catch (error) {
      console.error("EmailDigestService.enviarResumo", error);
    }
    return resultado;
  }
}
