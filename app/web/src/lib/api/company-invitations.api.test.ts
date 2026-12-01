/** Mantém rotas, payloads e respostas de gestão de equipe sincronizados ao contrato. */
import { beforeEach, describe, expect, it, vi } from "vitest";
const { get, post, deleteRequest, publicPost } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), deleteRequest: vi.fn(), publicPost: vi.fn() }));
vi.mock("./client", () => ({ apiClient: { get, post, delete: deleteRequest } }));
vi.mock("./public-http", () => ({ publicPost }));
import { companyInvitationsApi } from "./company-invitations.api";

beforeEach(() => vi.clearAllMocks());
describe("companyInvitationsApi", () => {
  it("consulta a equipe mínima sem receber identificador de empresa", async () => {
    const team = { company: { id: "alpha", name: "Alpha" }, members: [] };
    get.mockResolvedValue({ data: team });
    await expect(companyInvitationsApi.readTeam()).resolves.toEqual(team);
    expect(get).toHaveBeenCalledWith("/companies/me/team");
  });
  it("lista membros, convites e histórico append-only", async () => {
    get.mockResolvedValue({ data: [] });
    await companyInvitationsApi.listMembers();
    await companyInvitationsApi.list();
    await companyInvitationsApi.history();
    expect(get).toHaveBeenNthCalledWith(1, "/companies/me/members");
    expect(get).toHaveBeenNthCalledWith(2, "/companies/me/invitations");
    expect(get).toHaveBeenNthCalledWith(3, "/companies/me/invitations/history");
  });
  it("envia convites, reenvia, revoga e desativa usando ids codificados", async () => {
    post.mockResolvedValue({ data: { invitation: {}, delivery: "SENT" } });
    deleteRequest.mockResolvedValue({ data: undefined });
    await companyInvitationsApi.create({ name: "Membro", email: "membro@example.test" });
    await companyInvitationsApi.resend("invite/1");
    await companyInvitationsApi.revoke("invite/1");
    await companyInvitationsApi.deactivateMember("user/1");
    expect(post).toHaveBeenNthCalledWith(1, "/companies/me/invitations", { name: "Membro", email: "membro@example.test" });
    expect(post).toHaveBeenNthCalledWith(2, "/companies/me/invitations/invite%2F1/resend", {});
    expect(deleteRequest).toHaveBeenNthCalledWith(1, "/companies/me/invitations/invite%2F1");
    expect(deleteRequest).toHaveBeenNthCalledWith(2, "/companies/me/members/user%2F1");
  });
  it("usa empresa administrativa explícita e codifica identificadores", async () => {
    get.mockResolvedValue({ data: [] });
    post.mockResolvedValue({ data: {} });
    deleteRequest.mockResolvedValue({ data: undefined });
    const scoped = companyInvitationsApi.forCompany("company/a");
    await scoped.listMembers();
    await scoped.create({ name: "Pessoa", email: "pessoa@example.test" });
    await scoped.revoke("invite/1");
    expect(get).toHaveBeenCalledWith("/companies/admin/company%2Fa/members");
    expect(post).toHaveBeenCalledWith("/companies/admin/company%2Fa/invitations", { name: "Pessoa", email: "pessoa@example.test" });
    expect(deleteRequest).toHaveBeenCalledWith("/companies/admin/company%2Fa/invitations/invite%2F1");
  });
  it("mantém ativação pública separada do cliente autenticado", async () => {
    publicPost.mockResolvedValueOnce({ valid: true }).mockResolvedValueOnce(undefined);
    await expect(companyInvitationsApi.validatePublic("team_token")).resolves.toEqual({ valid: true });
    await companyInvitationsApi.activatePublic({ token: "team_token", password: "senha-segura" });
    expect(publicPost).toHaveBeenNthCalledWith(1, "/company-invitations/validate", { token: "team_token" });
    expect(publicPost).toHaveBeenNthCalledWith(2, "/company-invitations/activate", { token: "team_token", password: "senha-segura" });
  });
});
