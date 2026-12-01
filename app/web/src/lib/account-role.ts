// Formata o papel da sessão em PT-BR para o menu da conta e a página de perfil.
// A mesma formatação mantém o papel da empresa consistente nos dois lugares.
import type { User } from "../types/auth.types";

const ROLE_LABEL: Record<User["role"], string> = {
  ADMIN: "Administrador",
  CLIENT: "Cliente",
  PENTESTER: "Analista",
};

const COMPANY_ROLE_LABEL: Record<string, string | undefined> = {
  OWNER: "Responsável",
  MEMBER: "Membro",
};

export function formatAccountRole(user: Pick<User, "role" | "companyRole">): string {
  const label = ROLE_LABEL[user.role] ?? user.role;
  const companyRole = user.role === "CLIENT" ? COMPANY_ROLE_LABEL[user.companyRole ?? ""] : undefined;
  return companyRole ? `${label} · ${companyRole}` : label;
}
