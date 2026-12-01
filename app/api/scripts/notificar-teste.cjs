/**
 * notificar-teste.cjs — envia UMA notificação de demonstração (central do app + push) aos CLIENT de uma empresa.
 *
 * Serve para ensaiar a apresentação sem esperar uma CVE real da Threat Intel nem criar um finding como pentester.
 * Roda dentro do container da API (a imagem não leva a pasta scripts/, por isso o arquivo entra por stdin):
 *   npm run demo:notificar                  → CVE do catálogo KEV (toque abre Segurança > Threat Intel)
 *   npm run demo:notificar:finding          → finding crítico (toque abre o finding mais recente da empresa)
 * Para outra empresa: docker compose exec -T -e EMPRESA="Nome" api node - < app/api/scripts/notificar-teste.cjs
 *
 * Variáveis opcionais:
 *   EMPRESA  trecho do nome da empresa (padrão "Rota Express")
 *   TIPO     "cve" (padrão) ou "finding"
 *
 * Regras: o texto vem marcado como [TESTE]; só usuários CLIENT recebem (o app mobile é deles);
 * nunca imprime token, e-mail nem outro dado pessoal. Não altera findings, empresas nem usuários.
 */
const { PrismaClient } = require("@prisma/client");
const { Expo } = require("expo-server-sdk");

async function main() {
  const prisma = new PrismaClient();
  try {
    const empresa = process.env.EMPRESA || "Rota Express";
    const tipo = process.env.TIPO === "finding" ? "finding" : "cve";

    const empresas = await prisma.company.findMany({ where: { name: { contains: empresa } }, select: { id: true, name: true }, take: 5 });
    if (empresas.length === 0) { console.log(`Nenhuma empresa com "${empresa}" no nome. Use EMPRESA="trecho do nome".`); return; }
    if (empresas.length > 1) {
      console.log(`Mais de uma empresa combina com "${empresa}": ${empresas.map((c) => c.name).join(", ")}. Seja mais específico em EMPRESA.`);
      return;
    }
    const company = empresas[0];

    const clientes = await prisma.user.findMany({ where: { companyId: company.id, role: "CLIENT", deactivatedAt: null }, select: { id: true, name: true, expoPushToken: true } });
    if (clientes.length === 0) { console.log(`"${company.name}" não tem usuário CLIENT.`); return; }

    let aviso = {
      category: "THREAT_KEV",
      title: "[TESTE] CVE-2026-0001 está sendo explorada ativamente",
      message: "A CVE entrou no catálogo KEV da CISA e afeta nginx. CVSS 9.8 · explorada ativamente (KEV).",
      link: "/threat-intel?aba=afeta",
    };
    const extra = {};
    if (tipo === "finding") {
      const vuln = await prisma.vulnerability.findFirst({ where: { companyId: company.id }, orderBy: { createdAt: "desc" }, select: { id: true, title: true } });
      if (!vuln) { console.log("A empresa ainda não tem finding. Use o tipo cve (npm run demo:notificar)."); return; }
      aviso = { category: "FINDING_CRITICO", title: "[TESTE] Novo finding crítico", message: vuln.title, link: `/findings/${vuln.id}` };
      extra.vulnerabilityId = vuln.id;
    }

    await prisma.notification.createMany({ data: clientes.map((c) => ({ userId: c.id, ...aviso })) });

    const validos = (c) => !!c.expoPushToken && Expo.isExpoPushToken(c.expoPushToken);
    const comToken = clientes.filter(validos);
    let enviados = 0;
    if (comToken.length > 0) {
      const expo = new Expo();
      const tickets = await expo.sendPushNotificationsAsync(comToken.map((c) => ({
        to: c.expoPushToken, sound: "default", title: aviso.title, body: aviso.message, data: { category: aviso.category, link: aviso.link, ...extra },
      })));
      enviados = tickets.filter((t) => t.status === "ok").length;
      for (const t of tickets) if (t.status === "error") console.log(`Falha no push: ${t.message}${t.details && t.details.error ? ` (${t.details.error})` : ""}`);
    }

    console.log(`Empresa: ${company.name} · tipo: ${tipo}`);
    for (const c of clientes) console.log(`- ${c.name}: central ✔ · push ${validos(c) ? "com token registrado" : "SEM token (abra o app e faça login)"}`);
    console.log(`Resultado: ${clientes.length} na central, ${enviados}/${comToken.length} push enviado(s).`);
    if (comToken.length === 0) console.log("Sem push: confira em Minha conta se as notificações estão \"Ativadas\" (veja docs/DEMO.md, seção Notificações no celular).");
    else if (enviados > 0) console.log("O push entrega em segundos. Com o app aberto o banner desce no topo; o sino atualiza a cada 5 s.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => { console.error("Falha:", error instanceof Error ? error.message : error); process.exitCode = 1; });
