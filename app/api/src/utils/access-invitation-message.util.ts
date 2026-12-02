// Monta o convite de acesso em texto e HTML seguros, com o segredo no fragmento.
// Existe para padronizar o link e o prazo; é consumido pelo serviço de convites.

import type { EmailMessage } from "../models/email.model";
import { isSingleEmailAddress } from "../models/email.model";
import { emailParagraph, renderEmailLayout } from "./email-layout.util";

type AccessInvitationMessageInput = {
  to: string;
  name: string;
  token: string;
  expiresAt: Date;
};

const SUBJECT = "Seu acesso ao Vulnera foi aprovado";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/gu, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function buildInvitationUrl(publicWebUrl: string, token: string): string {
  if (publicWebUrl !== publicWebUrl.trim() || /[?#]/u.test(publicWebUrl)) {
    throw new Error("INVALID_PUBLIC_WEB_URL");
  }

  let base: URL;
  try {
    base = new URL(publicWebUrl);
  } catch {
    throw new Error("INVALID_PUBLIC_WEB_URL");
  }

  const hostname = base.hostname.toLowerCase().replace(/^\[|\]$/gu, "");
  const isLoopback = hostname === "localhost"
    || hostname === "::1"
    || /^127(?:\.\d{1,3}){3}$/u.test(hostname);
  const isStrictOrigin = base.username === ""
    && base.password === ""
    && base.pathname === "/"
    && base.search === ""
    && base.hash === "";
  const isAllowedProtocol = base.protocol === "https:"
    || (base.protocol === "http:" && isLoopback);

  if (!isStrictOrigin || !isAllowedProtocol) throw new Error("INVALID_PUBLIC_WEB_URL");
  return new URL(`/activate-account#token=${token}`, base.origin).toString();
}

/** Gera o convite com token canônico de 32 bytes e validade em Brasília. */
export function buildAccessInvitationMessage(
  input: AccessInvitationMessageInput,
  publicWebUrl: string,
): EmailMessage {
  if (!isSingleEmailAddress(input.to)) throw new Error("INVALID_EMAIL_ADDRESS");
  if (typeof input.name !== "string") throw new Error("INVALID_NAME");
  if (
    typeof input.token !== "string"
    || !/^[A-Za-z0-9_-]{43}$/u.test(input.token)
    || Buffer.from(input.token, "base64url").length !== 32
    || Buffer.from(input.token, "base64url").toString("base64url") !== input.token
  ) {
    throw new Error("INVALID_ACCESS_INVITATION_TOKEN");
  }
  if (!(input.expiresAt instanceof Date) || !Number.isFinite(input.expiresAt.getTime())) {
    throw new Error("INVALID_ACCESS_INVITATION_EXPIRY");
  }

  const link = buildInvitationUrl(publicWebUrl, input.token);
  const safeName = escapeHtml(input.name);
  const expiry = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(input.expiresAt);

  return {
    to: input.to,
    subject: SUBJECT,
    text: `Olá, ${input.name}.

Sua solicitação de acesso ao Vulnera foi aprovada. Falta só criar sua senha para ativar a conta:
${link}

O convite vale até ${expiry} (horário de Brasília) e só pode ser usado uma vez. Se você não pediu acesso ao Vulnera, ignore este e-mail.`,
    html: renderEmailLayout({
      publicWebUrl,
      preheader: "Falta só criar sua senha para entrar no Vulnera.",
      title: "Seu acesso foi aprovado",
      bodyHtml: emailParagraph(`Olá, ${safeName}.`)
        + emailParagraph("Sua solicitação de acesso ao Vulnera foi aprovada. Falta só um passo: criar sua senha e ativar a conta."),
      cta: { label: "Ativar minha conta", href: link },
      noteHtml: `O convite vale até <strong>${escapeHtml(expiry)}</strong> (horário de Brasília) e só pode ser usado uma vez. Se você não pediu acesso ao Vulnera, ignore este e-mail.`,
    }),
  };
}
