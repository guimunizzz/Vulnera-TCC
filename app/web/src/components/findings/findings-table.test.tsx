/**
 * findings-table.test.tsx
 *
 * O QUE COBRE
 * WEB-FUT-11 — o chip de filtro vindo da URL mostra o NOME da entidade, não o
 * id cru, e cai no id quando o nome não pode ser resolvido.
 *
 *   FIND-CHIP-01  applicationId na URL vira "aplicação = <nome>"
 *   FIND-CHIP-02  id que não está na lista (busca falhou / sem permissão) fica como id
 *
 * As consultas de dados são mockadas: o que se verifica é a ligação entre a
 * lista de entidades e o rótulo do chip, não a API.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { FindingsTable } from "./findings-table";
import { useEntidadesSugeriveis } from "../../hooks/use-entidades-sugeriveis";

vi.mock("../../hooks/use-entidades-sugeriveis", () => ({
  useEntidadesSugeriveis: vi.fn(),
}));

vi.mock("../../hooks/use-findings", () => ({
  useFindings: () => ({ dados: undefined, carregando: false, atualizando: false, erro: null, recarregar: () => {} }),
}));

vi.mock("../../hooks/use-findings-export", () => ({
  useFindingsExport: () => ({}),
}));

function renderizar(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <FindingsTable syncToUrl />
    </MemoryRouter>,
  );
}

describe("FindingsTable — chips de entidade vindos da URL", () => {
  beforeEach(() => {
    vi.mocked(useEntidadesSugeriveis).mockReset();
  });

  it("FIND-CHIP-01 — applicationId na URL mostra o nome da aplicação no chip", () => {
    vi.mocked(useEntidadesSugeriveis).mockReturnValue({
      aplicacao: [{ id: "cmw1234567890", nome: "Portal Vulnera" }],
    });

    renderizar("/findings?applicationId=cmw1234567890");

    expect(screen.getByText("aplicação = Portal Vulnera")).toBeInTheDocument();
    expect(screen.queryByText(/cmw1234567890/)).not.toBeInTheDocument();
  });

  it("FIND-CHIP-02 — sem o nome na lista (busca falhou ou sem permissão) o chip mostra o id", () => {
    vi.mocked(useEntidadesSugeriveis).mockReturnValue({});

    renderizar("/findings?applicationId=cmw1234567890");

    expect(screen.getByText("aplicação = cmw1234567890")).toBeInTheDocument();
  });
});
