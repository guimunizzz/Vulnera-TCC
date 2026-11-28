/**
 * notificar-teste.cjs — envia UMA notificação de demonstração (central + push) aos CLIENT de uma empresa.
 * Uso dentro do container da API, sem precisar reconstruir a imagem:
 *   PowerShell: Get-Content app/api/scripts/notificar-teste.cjs | docker compose exec -T api node -
 * Variáveis opcionais (docker compose exec -T -e NOME=valor api node -):
 *   EMPRESA  trecho do nome da empresa (padrão "Rota Express")
 *   TIPO     "cve" (padrão, abre a Threat Intel) ou "finding" (abre o finding mais recente da empresa)
 * O texto vem marcado como [TESTE]. Não imprime tokens nem dados pessoais.
 */
const { PrismaClient } = require("@prisma/client");
const { Expo } = require("expo-server-sdk");

async function main() {
  const prisma = new PrismaClient();
  try {
    const empresa = process.env.EMPRESA || "Rota Express";
    const tipo = process.env.TIPO === "finding" ? "finding" : "cve";
    const company = await prisma.company.findFirst({ where: { name: { contains: empresa } } });
    if (!company) { console.log(`Empresa não encontrada: "${empresa}"`); return; }
    const clientes = await prisma.user.findMany({ where: { companyId: company.id, role: "CLIENT" }, select: { id: true, expoPushToken: true } });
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
      if (!vuln) { console.log("A empresa ainda não tem finding; use TIPO=cve."); return; }
      aviso = { category: "FINDING_CRITICO", title: "[TESTE] Novo finding crítico", message: vuln.title, link: `/findings/${vuln.id}` };
      extra.vulnerabilityId = vuln.id;
    }

    await prisma.notification.createMany({ data: clientes.map((c) => ({ userId: c.id, ...aviso })) });
    const comToken = clientes.filter((c) => c.expoPushToken && Expo.isExpoPushToken(c.expoPushToken));
    let enviados = 0;
    if (comToken.length > 0) {
      const expo = new Expo();
      const tickets = await expo.sendPushNotificationsAsync(comToken.map((c) => ({
        to: c.expoPushToken, sound: "default", title: aviso.title, body: aviso.message, data: { category: aviso.category, link: aviso.link, ...extra },
      })));
      enviados = tickets.filter((t) => t.status === "ok").length;
      for (const t of tickets) if (t.status === "error") console.log("Falha no push:", t.message);
    }
    console.log(`Empresa "${company.name}": ${clientes.length} cliente(s) na central, ${enviados}/${comToken.length} push enviado(s). Tipo: ${tipo}.`);
    if (comToken.length === 0) console.log("Nenhum CLIENT com push registrado: abra o app no iPhone, faça login e aceite as notificações.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => { console.error("Falha:", error instanceof Error ? error.message : error); process.exitCode = 1; });
