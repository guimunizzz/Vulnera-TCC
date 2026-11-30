/**
 * finding-detail-page.test.tsx
 *
 * O QUE FAZ: verifica a recuperação do detalhe após uma leitura que falhou.
 * POR QUE EXISTE: "Tentar novamente" precisa consultar o mesmo finding e
 * manter a pessoa na página em que pediu os dados.
 * Também: o selo "Correção verificada" (FILA-FUT-01) e o destaque do fechar.
 * QUEM CONSOME: suíte Vitest do frontend e regressão de navegação de findings.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { AxiosError, AxiosHeaders } from "axios";
import { createQueryClient } from "../lib/query-client";
import { useAuthStore } from "../store/auth.store";
import type { Vulnerability } from "../types/vulnerability.types";
import { FindingDetailPage } from "./finding-detail-page";

const api = vi.hoisted(() => ({ getById: vi.fn(), panels: vi.fn(() => null) }));
vi.mock("../lib/api/vulnerabilities.api", () => ({ vulnerabilitiesApi: { getById: api.getById } }));

// Estes painéis têm consultas próprias; aqui importa a recuperação do finding.
vi.mock("../components/findings/risk-acceptance-panel", () => ({ RiskAcceptancePanel: api.panels }));
vi.mock("../components/findings/how-to-fix-panel", () => ({ HowToFixPanel: api.panels }));
vi.mock("../components/findings/evidence-uploader", () => ({ EvidenceUploader: api.panels }));
vi.mock("../components/findings/comment-timeline", () => ({ CommentTimeline: api.panels }));
vi.mock("../components/findings/audit-trail", () => ({ AuditTrail: api.panels }));
vi.mock("../components/findings/override-severity-dialog", () => ({ OverrideSeverityDialog: () => null }));

const clients: QueryClient[] = [];
const finding: Vulnerability = {
  id: "finding-1", title: "Finding recuperado", description: "Descrição do finding recuperado",
  owaspCategory: "A01", cvssVector: null, cvssScore: null,
  severityCalculated: "MEDIUM", severityFinal: "MEDIUM", severityOverrideReason: null,
  impact: null, recommendation: null, status: "OPEN", aiAssisted: false,
  projectId: "project-1", applicationId: "app-1", companyId: "company-1",
  createdBy: "user-1", assignedTo: null,
  createdAt: "2026-09-01T00:00:00.000Z", updatedAt: "2026-09-01T00:00:00.000Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({
    accessToken: "token", refreshToken: "refresh",
    user: { id: "user-1", name: "Cliente", email: "client@vulnera.test", role: "CLIENT",
      companyId: "company-1", createdAt: "2026-09-01T00:00:00.000Z" },
  });
});

afterEach(() => {
  clients.splice(0).forEach((client) => client.clear());
  useAuthStore.setState({ accessToken: null, refreshToken: null, user: null });
});

describe("Recuperação do detalhe de finding", () => {
  it("FIND-RETRY-01 — Tentar novamente refaz o GET e permanece no detalhe", async () => {
    const initialError = new AxiosError("Falha inicial", AxiosError.ERR_BAD_RESPONSE, undefined, undefined, {
      status: 500, statusText: "Internal Server Error", data: { error: "INTERNAL_ERROR" },
      headers: {}, config: { headers: new AxiosHeaders() },
    });
    api.getById.mockRejectedValueOnce(initialError).mockResolvedValue(finding);
    const client = createQueryClient();
    client.setDefaultOptions({ queries: { retry: false } });
    clients.push(client);
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/projects", "/findings/finding-1"]} initialIndex={1}>
          <Routes>
            <Route path="/projects" element={<p>Página anterior de projetos</p>} />
            <Route path="/findings/:id" element={<FindingDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByRole("heading", { name: "Não foi possível carregar o recurso" })).toBeInTheDocument();
    expect(api.getById).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByRole("heading", { name: "Finding recuperado" })).toBeInTheDocument();
    expect(api.getById).toHaveBeenCalledTimes(2);
    expect(api.getById).toHaveBeenNthCalledWith(1, "finding-1");
    expect(api.getById).toHaveBeenNthCalledWith(2, "finding-1");
    expect(screen.queryByText("Página anterior de projetos")).not.toBeInTheDocument();
  });

  it.each([403, 404])("FIND-ACCESS-01 — HTTP %s usa mensagem neutra sem retry ou painéis do finding", async (status) => {
    api.getById.mockRejectedValue(new AxiosError("Recusado", AxiosError.ERR_BAD_RESPONSE, undefined, undefined, {
      status, statusText: "Error", data: { error: "FORBIDDEN", title: "Finding de outro tenant" },
      headers: {}, config: { headers: new AxiosHeaders() },
    }));
    const client = createQueryClient();
    clients.push(client);
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/findings/finding-1"]}>
          <Routes><Route path="/findings/:id" element={<FindingDetailPage />} /></Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    await screen.findByRole("heading", { name: "Recurso indisponível" });
    expect(screen.getByRole("link", { name: "Voltar para findings" })).toHaveAttribute("href", "/findings");
    expect(screen.queryByRole("button", { name: "Tentar novamente" })).not.toBeInTheDocument();
    expect(screen.queryByText("Finding de outro tenant")).not.toBeInTheDocument();
    expect(api.getById).toHaveBeenCalledTimes(1);
    expect(api.panels).not.toHaveBeenCalled();
  });
});

describe("Correção verificada (FILA-FUT-01)", () => {
  const abrir = (dados: Vulnerability) => {
    api.getById.mockResolvedValue(dados);
    const client = createQueryClient();
    clients.push(client);
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/findings/finding-1"]}>
          <Routes>
            <Route path="/findings/:id" element={<FindingDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
  };
  const comoPentester = () =>
    useAuthStore.setState({
      user: { id: "user-2", name: "Pentester", email: "pentester@vulnera.test", role: "PENTESTER",
        companyId: null, createdAt: "2026-09-01T00:00:00.000Z" },
    });

  it("FIND-VER-01 — FIXED verificada mostra o selo, a explicação e destaca Fechar", async () => {
    comoPentester();
    abrir({ ...finding, status: "FIXED", fixVerification: { verifiedAt: "2026-11-28T12:00:00.000Z", importId: "imp-2" } });

    expect(await screen.findByText("Correção verificada")).toBeInTheDocument();
    expect(screen.getByText(/não traz mais este achado/)).toBeInTheDocument();
    // Variante primária do Button: o fechar vira a ação principal; reprovar segue secundária.
    expect(screen.getByRole("button", { name: "Fechar finding" })).toHaveClass("bg-accent");
    expect(screen.getByRole("button", { name: "Reprovar validação" })).not.toHaveClass("bg-accent");
  });

  it("FIND-VER-02 — sem verificação, nada de selo", async () => {
    comoPentester();
    abrir({ ...finding, status: "FIXED", fixVerification: null });

    expect(await screen.findByRole("heading", { name: "Finding recuperado" })).toBeInTheDocument();
    expect(screen.queryByText("Correção verificada")).not.toBeInTheDocument();
  });

  it("FIND-VER-03 — verificada por scan DAST real diz a origem da prova", async () => {
    comoPentester();
    abrir({ ...finding, status: "FIXED", sourceType: "DAST_IMPORT", fixVerification: { verifiedAt: "2026-11-28T12:00:00.000Z", importId: null, dastScanId: "scan-2" } });

    expect(await screen.findByText("Correção verificada")).toBeInTheDocument();
    expect(screen.getByText(/Um scan DAST real/)).toBeInTheDocument();
    expect(screen.queryByText(/rode um novo scan DAST/)).not.toBeInTheDocument();
  });

  it("FIND-VER-04 — DAST corrigido sem prova sugere o rescan do mesmo alvo", async () => {
    comoPentester();
    abrir({ ...finding, status: "FIXED", sourceType: "DAST_IMPORT", fixVerification: null });

    expect(await screen.findByText(/rode um novo scan DAST real do mesmo alvo/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "DAST" })).toHaveAttribute("href", "/dast");
  });
});
