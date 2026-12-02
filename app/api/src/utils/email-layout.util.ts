// Moldura HTML comum dos e-mails do Vulnera (cabeçalho com a marca, cartão,
// botão e rodapé). Tabelas e estilo inline porque Gmail e Outlook ignoram
// <style> e flexbox. Recebe trechos JÁ escapados por quem monta a mensagem;
// o que é texto puro aqui (título, prévia, rótulo do botão) é escapado aqui.

const FONTE = "font-family:'Segoe UI',Helvetica,Arial,sans-serif";
const ROXO = "#7c3aed";

function escapeHtml(value: string): string {
  const entidades: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return value.replace(/[&<>"']/gu, (c) => entidades[c] ?? c);
}

/** Parágrafo do corpo, com o estilo do layout. `html` já vem escapado. */
export function emailParagraph(html: string): string {
  return `<p style="margin:0 0 14px;${FONTE};font-size:15px;line-height:1.6;color:#3d3654">${html}</p>`;
}

export interface EmailLayoutInput {
  /** Origem pública da web; o símbolo é servido em `/email-logo.png`. */
  publicWebUrl: string;
  /** Linha que o cliente de e-mail mostra ao lado do assunto (texto puro). */
  preheader: string;
  /** Título do cartão (texto puro). */
  title: string;
  /** Corpo já escapado; use `emailParagraph` para cada parágrafo. */
  bodyHtml: string;
  /** Botão principal. `href` é a URL final, ainda não escapada. */
  cta?: { label: string; href: string };
  /** Aviso em destaque abaixo do botão (prazo, "ignore se..."), já escapado. */
  noteHtml?: string;
  /** Linha extra do rodapé, já escapada. */
  footerHtml?: string;
}

export function renderEmailLayout(input: EmailLayoutInput): string {
  const logo = escapeHtml(new URL("/email-logo.png", input.publicWebUrl).toString());
  const botao = input.cta
    ? (() => {
        const href = escapeHtml(input.cta.href);
        return `<tr><td style="padding:6px 32px 4px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:8px;background:${ROXO}">
<a href="${href}" style="display:inline-block;padding:13px 28px;${FONTE};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px">${escapeHtml(input.cta.label)}</a>
</td></tr></table>
<p style="margin:16px 0 0;${FONTE};font-size:12px;line-height:1.5;color:#7a7290">Se o botão não abrir, copie este endereço no navegador:<br><a href="${href}" style="color:#6d28d9;word-break:break-all">${href}</a></p>
</td></tr>`;
      })()
    : "";
  const aviso = input.noteHtml
    ? `<tr><td style="padding:20px 32px 0"><p style="margin:0;padding:14px 16px;background:#f5f2fd;border-left:3px solid ${ROXO};border-radius:6px;${FONTE};font-size:13px;line-height:1.55;color:#4f4766">${input.noteHtml}</p></td></tr>`
    : "";

  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapeHtml(input.title)}</title></head>
<body style="margin:0;padding:0;background:#f3f0fa">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(input.preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f0fa"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e4ddf3;border-radius:12px;overflow:hidden">
<tr><td style="background:#0d0a14;padding:22px 32px;border-bottom:4px solid ${ROXO}">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:12px;vertical-align:middle"><img src="${logo}" width="30" height="34" alt="" style="display:block;border:0"></td>
<td style="vertical-align:middle;${FONTE}"><div style="font-size:18px;font-weight:700;letter-spacing:3px;color:#ffffff">VULNERA</div><div style="font-size:10px;font-weight:600;letter-spacing:4px;color:#a89cc8">SECURITY</div></td>
</tr></table>
</td></tr>
<tr><td style="padding:30px 32px 4px">
<h1 style="margin:0 0 18px;${FONTE};font-size:22px;line-height:1.3;font-weight:700;color:#1b1530">${escapeHtml(input.title)}</h1>
${input.bodyHtml}
</td></tr>
${botao}
${aviso}
<tr><td style="padding:28px 32px 0"></td></tr>
</table>
<p style="max-width:560px;margin:18px auto 0;${FONTE};font-size:12px;line-height:1.5;color:#8a83a0">Vulnera Security · gestão de vulnerabilidades${input.footerHtml ? `<br>${input.footerHtml}` : ""}</p>
</td></tr></table>
</body></html>`;
}
