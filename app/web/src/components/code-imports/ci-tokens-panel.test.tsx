/**
 * ci-tokens-panel.test.tsx — tokens de ingestão pela CI (CODE-FUT-01): o valor
 * aparece uma vez, com o exemplo de curl, e some ao confirmar; revogar só
 * para token ativo.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CiTokensPanel } from "./ci-tokens-panel";
import type { IngestToken } from "../../types/code-import.types";

const api = vi.hoisted(() => ({ listIngestTokens: vi.fn(), createIngestToken: vi.fn(), revokeIngestToken: vi.fn() }));
vi.mock("../../lib/api/code-imports.api", () => ({ codeImportsApi: api }));
vi.mock("../../lib/api/projects.api", () => ({ projectsApi: { list: async () => [{ id: "p1", name: "Portal" }] } }));

const base: IngestToken = {
  id: "t1", projectId: "p1", projectName: "Portal", name: "GitHub Actions", tokenPrefix: "vit_abcd1234",
  expiresAt: "2027-02-26T00:00:00.000Z", revokedAt: null, lastUsedAt: null, createdAt: "2026-11-28T00:00:00.000Z", state: "ACTIVE",
};

function renderPainel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CiTokensPanel />
    </QueryClientProvider>,
  );
}

beforeEach(() => vi.clearAllMocks());

describe("Integração com a CI", () => {
  it("CI-TOK-01 cria token, mostra o valor uma vez e esconde ao confirmar", async () => {
    api.listIngestTokens.mockResolvedValue([]);
    api.createIngestToken.mockResolvedValue({ ...base, token: "vit_segredo-de-teste" });
    renderPainel();

    await screen.findByRole("option", { name: "Portal" }); // a lista de projetos é assíncrona
    fireEvent.change(screen.getByLabelText(/Projeto/), { target: { value: "p1" } });
    fireEvent.change(screen.getByLabelText(/Nome do token/), { target: { value: "  GitHub Actions " } });
    fireEvent.click(screen.getByRole("button", { name: "Criar token" }));

    await waitFor(() => expect(api.createIngestToken).toHaveBeenCalledWith({ projectId: "p1", name: "GitHub Actions", expiresInDays: 90 }));
    expect(await screen.findByTestId("ci-token-valor")).toHaveTextContent("vit_segredo-de-teste");
    expect(screen.getByText(/Authorization: Bearer vit_segredo-de-teste/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Já guardei" }));
    expect(screen.queryByText(/vit_segredo-de-teste/)).not.toBeInTheDocument();
  });

  it("CI-TOK-02 lista com estado; revogar só aparece no token ativo", async () => {
    api.listIngestTokens.mockResolvedValue([base, { ...base, id: "t2", name: "Antigo", state: "REVOKED", revokedAt: "2026-11-20T00:00:00.000Z" }]);
    api.revokeIngestToken.mockResolvedValue({ ...base, state: "REVOKED" });
    renderPainel();

    expect(await screen.findByText("ativo")).toBeInTheDocument();
    expect(screen.getByText("revogado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Revogar o token Antigo" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Revogar o token GitHub Actions" }));
    await waitFor(() => expect(api.revokeIngestToken).toHaveBeenCalledWith("t1"));
  });
});
