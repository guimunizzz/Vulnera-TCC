/**
 * exposure-remediation-lifecycle.spec.ts (e2e)
 *
 * O QUE FAZ
 * Exercita os quatro checkpoints de Exposure & Remediation Management que
 * dependem de ciclo de vida: contexto da aplicação, alçada do CLIENT OWNER,
 * filtro/SLA e aceite formal de risco entre papéis.
 *
 * POR QUE EXISTE
 * A API pode responder corretamente e ainda assim a tela não reidratar VRS,
 * bloquear uma redução ou manter a distinção entre aceite e status. Cada
 * cenário cria um finding prefixado pela API, dirige o fluxo pela UI e remove
 * somente o registro que criou.
 *
 * QUEM CONSOME
 * Playwright contra a stack real (`app/web/playwright.config.ts`).
 */

import { expect, test, type APIRequestContext } from "@playwright/test";
import {
  API_URL,
  criarFindingDeTeste,
  login,
  loginViaApi,
  removerFindingDeTeste,
  type FindingFixture,
} from "./helpers";

interface ApplicationFixture {
  id: string;
  name: string;
  criticality: string;
  environment: string;
  dataSensitivity: string;
  internetFacing: boolean;
  businessOwner: string | null;
  technicalOwner: string | null;
}

interface ProjectFixture {
  id: string;
  applicationId: string;
}

interface FindingFixtureResponse {
  id: string;
  title: string;
  status: string;
  vrs: {
    score: number | null;
    band: string | null;
    factors: { factors: Array<{ name: string; value: string | boolean; points: number }> } | null;
  } | null;
  sla: {
    state: string;
    remainingMs: number | null;
  } | null;
}

interface RiskChange {
  field: "criticality" | "environment" | "dataSensitivity" | "internetFacing";
  value: string | boolean;
  label: string;
}

async function obterAplicacaoDaFixture(
  request: APIRequestContext,
  finding: FindingFixture,
): Promise<ApplicationFixture> {
  const pentesterToken = await loginViaApi(request, "pentester");
  const projetoResposta = await request.get(`${API_URL}/projects/${finding.projectId}`, {
    headers: { Authorization: `Bearer ${pentesterToken}` },
  });
  expect(projetoResposta.status(), await projetoResposta.text()).toBe(200);
  const projeto = (await projetoResposta.json()) as ProjectFixture;

  const adminToken = await loginViaApi(request, "admin");
  const aplicacaoResposta = await request.get(`${API_URL}/applications/${projeto.applicationId}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  expect(aplicacaoResposta.status(), await aplicacaoResposta.text()).toBe(200);
  return (await aplicacaoResposta.json()) as ApplicationFixture;
}

async function obterFinding(
  request: APIRequestContext,
  findingId: string,
  quem: "admin" | "clientOwner" = "admin",
): Promise<FindingFixtureResponse> {
  const token = await loginViaApi(request, quem);
  const resposta = await request.get(`${API_URL}/vulnerabilities/${findingId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(resposta.status(), await resposta.text()).toBe(200);
  return (await resposta.json()) as FindingFixtureResponse;
}

async function atualizarContexto(
  request: APIRequestContext,
  aplicacao: ApplicationFixture,
  contexto: Pick<ApplicationFixture, "criticality" | "environment" | "dataSensitivity" | "internetFacing">,
): Promise<void> {
  const token = await loginViaApi(request, "admin");
  const resposta = await request.put(`${API_URL}/applications/${aplicacao.id}`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      criticality: contexto.criticality,
      environment: contexto.environment,
      dataSensitivity: contexto.dataSensitivity,
      internetFacing: contexto.internetFacing,
      businessOwner: aplicacao.businessOwner,
      technicalOwner: aplicacao.technicalOwner,
    },
  });
  expect(resposta.status(), await resposta.text()).toBe(200);
}

function escolherReducao(aplicacao: ApplicationFixture): RiskChange {
  if (aplicacao.criticality !== "LOW") return { field: "criticality", value: "LOW", label: "Baixa" };
  if (aplicacao.environment !== "DEV") {
    return { field: "environment", value: "DEV", label: "Desenvolvimento" };
  }
  if (aplicacao.dataSensitivity !== "PUBLIC") {
    return { field: "dataSensitivity", value: "PUBLIC", label: "Público" };
  }
  if (aplicacao.internetFacing) {
    return { field: "internetFacing", value: false, label: "Interna" };
  }
  throw new Error("a fixture não tem nenhuma dimensão que o CLIENT OWNER possa tentar reduzir");
}

async function selecionarOpcao(page: Parameters<typeof login>[0], rotulo: string, opcao: string): Promise<void> {
  await page.getByLabel(rotulo).click();
  await page.getByRole("option", { name: opcao, exact: true }).click();
}

function textoDoSla(state: string): RegExp {
  if (state === "BREACHED") return /vencido/i;
  if (state === "DUE_SOON" || state === "ON_TRACK") return /vence em|no prazo/i;
  return /sem sla|resolvido/i;
}

test.describe("Exposure & Remediation lifecycle", () => {
  test("E2E-HARD-01 ADMIN muda contexto na UI e o finding reidrata VRS/breakdown após refresh", async ({ page, request }) => {
    const finding = await criarFindingDeTeste(request, "HARD-01-vrs");
    let aplicacao: ApplicationFixture | undefined;

    try {
      aplicacao = await obterAplicacaoDaFixture(request, finding);
      const contextoOriginal = { ...aplicacao };
      const novaCriticidade = aplicacao.criticality === "CRITICAL" ? "HIGH" : "CRITICAL";
      const antes = await obterFinding(request, finding.id);

      await login(page, "admin");
      await page.goto("/applications");
      const linha = page.getByRole("row", { name: new RegExp(aplicacao.name, "i") });
      await expect(linha).toBeVisible();
      await linha.getByRole("button", { name: "Contexto", exact: true }).click();
      await selecionarOpcao(page, "Criticidade", novaCriticidade === "CRITICAL" ? "Crítica" : "Alta");
      await page.getByRole("button", { name: "Salvar contexto", exact: true }).click();
      await expect(page.getByRole("dialog")).toHaveCount(0);

      const depois = await obterFinding(request, finding.id);
      expect(depois.vrs?.score).not.toBe(antes.vrs?.score);
      expect(depois.vrs?.score).not.toBeNull();

      await page.goto(`/findings/${finding.id}`);
      const contexto = page.getByRole("group", { name: "Contexto de risco da aplicação" });
      await expect(contexto.locator(`[title="Criticidade: ${novaCriticidade === "CRITICAL" ? "Crítica" : "Alta"}"]`)).toBeVisible();

      const blocoVrs = page.getByText("Prioridade (VRS):", { exact: true }).locator("..");
      await expect(blocoVrs).toContainText(String(depois.vrs!.score));
      await expect(blocoVrs.locator('[title*="Criticidade:"]').first()).toBeVisible();
      await expect(blocoVrs).toContainText("CVSS");

      await page.reload();
      await expect(page.getByText("Prioridade (VRS):", { exact: true }).locator("..")).toContainText(
        String(depois.vrs!.score),
      );
      await expect(page.getByRole("group", { name: "Contexto de risco da aplicação" })).toContainText(
        novaCriticidade === "CRITICAL" ? "Crítica" : "Alta",
      );

      await atualizarContexto(request, aplicacao, contextoOriginal);
    } finally {
      if (aplicacao) {
        // Também restaura em caso de falha de UI para não contaminar a base compartilhada.
        await atualizarContexto(request, aplicacao, aplicacao);
      }
      await removerFindingDeTeste(request, finding.id);
    }
  });

  test("E2E-HARD-02 CLIENT OWNER não consegue reduzir contexto", async ({ page, request }) => {
    const finding = await criarFindingDeTeste(request, "HARD-02-owner");
    let aplicacao: ApplicationFixture | undefined;

    try {
      aplicacao = await obterAplicacaoDaFixture(request, finding);
      const original = { ...aplicacao };
      const reducao = escolherReducao(aplicacao);

      await login(page, "clientOwner");
      await page.goto("/applications");
      const linha = page.getByRole("row", { name: new RegExp(aplicacao.name, "i") });
      await expect(linha).toBeVisible();
      await linha.getByRole("button", { name: "Contexto", exact: true }).click();

      if (reducao.field === "internetFacing") {
        await page.getByRole("switch", { name: "Exposta à internet" }).click();
      } else {
        await selecionarOpcao(page, {
          criticality: "Criticidade",
          environment: "Ambiente",
          dataSensitivity: "Sensibilidade do dado",
        }[reducao.field], reducao.label);
      }

      await expect(page.getByRole("alert")).toContainText(/reduz.*só um administrador/i);
      await expect(page.getByRole("button", { name: "Salvar contexto", exact: true })).toBeDisabled();

      const depois = await obterAplicacaoDaFixture(request, finding);
      expect({
        criticality: depois.criticality,
        environment: depois.environment,
        dataSensitivity: depois.dataSensitivity,
        internetFacing: depois.internetFacing,
      }).toEqual({
        criticality: original.criticality,
        environment: original.environment,
        dataSensitivity: original.dataSensitivity,
        internetFacing: original.internetFacing,
      });

      await page.getByRole("button", { name: "Cancelar", exact: true }).click();
    } finally {
      if (aplicacao) await atualizarContexto(request, aplicacao, aplicacao);
      await removerFindingDeTeste(request, finding.id);
    }
  });

  test("E2E-HARD-03 SLA aparece como texto e o filtro mantém o finding após reload", async ({ page, request }) => {
    const finding = await criarFindingDeTeste(request, "HARD-03-sla");

    try {
      const detalhe = await obterFinding(request, finding.id);
      expect(detalhe.sla?.state).toBeTruthy();
      const estado = detalhe.sla!.state;
      const filtro = ["NO_SLA", "ON_TRACK", "DUE_SOON", "BREACHED", "RESOLVED"].includes(estado)
        ? estado
        : "ON_TRACK";

      await login(page, "pentester");
      await page.goto("/findings");
      const campoFiltro = page.getByLabel(/Filtrar findings/i);
      await campoFiltro.fill(`sla = ${filtro}`);
      await page.keyboard.press("Escape");
      await expect(page.locator('[role="listbox"]')).toHaveCount(0);
      await campoFiltro.press("Enter");
      await expect(page).toHaveURL(new RegExp(`slaState=${filtro}`));

      const linha = page.getByRole("row", { name: new RegExp(finding.title, "i") });
      await expect(linha).toBeVisible();
      await expect(linha).toContainText(textoDoSla(estado));

      await page.reload();
      await expect(page).toHaveURL(new RegExp(`slaState=${filtro}`));
      await expect(page.getByRole("row", { name: new RegExp(finding.title, "i") })).toContainText(textoDoSla(estado));
    } finally {
      await removerFindingDeTeste(request, finding.id);
    }
  });

  test("E2E-HARD-04 CLIENT OWNER solicita e ADMIN aprova aceite sem fechar o finding", async ({ page, request }) => {
    const finding = await criarFindingDeTeste(request, "HARD-04-aceite");

    try {
      await login(page, "clientOwner");
      await page.goto(`/findings/${finding.id}`);
      const painel = page.getByRole("heading", { name: "Aceite formal de risco", exact: true }).locator("..");
      await expect(painel).toBeVisible();
      await painel.getByRole("button", { name: "Solicitar aceite", exact: true }).click();

      await page.getByLabel("Razão").fill("A correção depende de uma janela de mudança aprovada.");
      await page.getByLabel("Justificativa de negócio").fill(
        "O risco foi aceito temporariamente enquanto a equipe conclui a migração.",
      );
      await page.getByLabel("Controles compensatórios").fill("Monitoramento reforçado e regra de WAF ativa.");
      const solicitacao = page.waitForResponse(
        (r) =>
          r.url().includes(`/api/vulnerabilities/${finding.id}/risk-acceptances`) &&
          r.request().method() === "POST" &&
          r.status() === 201,
      );
      await page.getByRole("button", { name: "Solicitar", exact: true }).click();
      await solicitacao;
      await expect(page.getByText("Aguardando decisão", { exact: true })).toBeVisible();

      await login(page, "admin");
      await page.goto(`/findings/${finding.id}`);
      await expect(page.getByRole("button", { name: "Analisar pedido", exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Analisar pedido", exact: true }).click();
      await expect(page.getByRole("dialog", { name: "Analisar pedido de aceite" })).toBeVisible();

      await page.getByLabel("Parecer").fill("Aprovado pelo administrador responsável pela empresa.");
      const aprovacao = page.waitForResponse(
        (r) =>
          r.url().includes("/api/risk-acceptances/") &&
          r.url().endsWith("/approve") &&
          r.request().method() === "POST" &&
          r.status() === 200,
      );
      await page.getByRole("button", { name: "Aprovar aceite", exact: true }).click();
      await aprovacao;

      await expect(page.getByText("Risco aceito", { exact: true })).toBeVisible();
      await expect(page.getByText(/o finding continua aberto/i)).toBeVisible();
      await expect(page.getByText("Aberto", { exact: true }).first()).toBeVisible();

      await page.reload();
      await expect(page.getByText("Risco aceito", { exact: true })).toBeVisible();
      await expect(page.getByText(/o finding continua aberto/i)).toBeVisible();
      await expect(page.getByText("Aberto", { exact: true }).first()).toBeVisible();
    } finally {
      await removerFindingDeTeste(request, finding.id);
    }
  });
});
