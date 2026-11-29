/**
 * ci-tokens-panel.tsx
 *
 * O QUE FAZ: gestão dos tokens de ingestão pela CI (CODE-FUT-01), só para ADMIN.
 * Cria (o valor aparece UMA vez, com o exemplo de `curl`), lista e revoga.
 * POR QUE AQUI E NÃO NO DETALHE DO PROJETO: a ingestão é do módulo SAST/SCA, e
 * o token é por projeto — a lista mostra o projeto de cada um.
 */

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound } from "lucide-react";
import { codeImportsApi } from "../../lib/api/code-imports.api";
import { projectsApi } from "../../lib/api/projects.api";
import { useApiError } from "../../hooks/use-api-error";
import { Button } from "../ui/button";
import { Field } from "../ui/field";
import { Input } from "../ui/input";
import { Alert } from "../ui/alert";
import { Badge } from "../ui/badge";
import type { IngestToken, IngestTokenCreated } from "../../types/code-import.types";

const CLASSE_SELECT = "h-touch w-full rounded-control border border-default bg-surface px-3 text-sm text-fg";
const ESTADO: Record<IngestToken["state"], { texto: string; tom: "sucesso" | "neutro" | "atencao" }> = {
  ACTIVE: { texto: "ativo", tom: "sucesso" },
  EXPIRED: { texto: "expirado", tom: "atencao" },
  REVOKED: { texto: "revogado", tom: "neutro" },
};

function exemploCurl(token: string): string {
  const api = (import.meta.env.VITE_API_URL as string | undefined) ?? `${window.location.origin}/api`;
  return `curl -X POST "${api}/code-imports/ingest" \\\n  -H "Authorization: Bearer ${token}" \\\n  -F "file=@semgrep.sarif"`;
}

export function CiTokensPanel() {
  const queryClient = useQueryClient();
  const mensagemDeErro = useApiError();
  const [projectId, setProjectId] = useState("");
  const [nome, setNome] = useState("");
  const [dias, setDias] = useState("90");
  const [criado, setCriado] = useState<IngestTokenCreated | null>(null);

  const tokensQuery = useQuery({ queryKey: ["ingest-tokens"], queryFn: codeImportsApi.listIngestTokens });
  const projectsQuery = useQuery({ queryKey: ["projects"], queryFn: projectsApi.list });

  const criar = useMutation({
    mutationFn: () => codeImportsApi.createIngestToken({ projectId, name: nome.trim(), expiresInDays: Number(dias) }),
    onSuccess: (token) => {
      setCriado(token);
      setNome("");
      queryClient.invalidateQueries({ queryKey: ["ingest-tokens"] });
    },
  });
  const revogar = useMutation({
    mutationFn: (id: string) => codeImportsApi.revokeIngestToken(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ingest-tokens"] }),
  });

  const tokens = tokensQuery.data ?? [];
  const projetos = projectsQuery.data ?? [];
  const erro = criar.error ?? revogar.error;

  return (
    <section aria-labelledby="ci-tokens-titulo" className="mt-10 rounded-container border border-subtle bg-surface p-4">
      <h2 id="ci-tokens-titulo" className="flex items-center gap-2 text-lg font-semibold text-fg">
        <KeyRound size={18} aria-hidden="true" />
        Integração com a CI
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-fg-muted">
        Um token por projeto deixa a pipeline enviar o SARIF ou o SBOM direto, sem login. O valor aparece uma única
        vez; guarde-o como segredo da CI.
      </p>

      {erro && (
        <Alert tom="perigo" className="mt-3">
          {mensagemDeErro(erro)}
        </Alert>
      )}

      {criado && (
        <Alert tom="sucesso" className="mt-3">
          <p className="font-medium">Token "{criado.name}" criado para {criado.projectName}. Copie agora: ele não será mostrado de novo.</p>
          <pre className="mt-2 overflow-x-auto rounded-control bg-inset p-2 font-mono text-xs" data-testid="ci-token-valor">
            {criado.token}
          </pre>
          <pre className="mt-2 overflow-x-auto rounded-control bg-inset p-2 font-mono text-xs">{exemploCurl(criado.token)}</pre>
          <Button variant="sutil" className="mt-2" onClick={() => setCriado(null)}>
            Já guardei
          </Button>
        </Alert>
      )}

      <form
        className="mt-4 grid gap-3 sm:grid-cols-[2fr_2fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          criar.mutate();
        }}
      >
        <Field rotulo="Projeto" obrigatorio>
          {(attrs) => (
            <select {...attrs} className={CLASSE_SELECT} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">Selecione...</option>
              {projetos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field rotulo="Nome do token" obrigatorio dica="Ex.: GitHub Actions">
          {(attrs) => <Input {...attrs} value={nome} maxLength={100} onChange={(e) => setNome(e.target.value)} />}
        </Field>
        <Field rotulo="Validade (dias)">
          {(attrs) => <Input {...attrs} type="number" min={1} max={365} value={dias} onChange={(e) => setDias(e.target.value)} />}
        </Field>
        <Button type="submit" carregando={criar.isPending} disabled={!projectId || !nome.trim()}>
          Criar token
        </Button>
      </form>

      {tokensQuery.isSuccess && tokens.length === 0 && <p className="mt-4 text-sm text-fg-muted">Nenhum token criado ainda.</p>}
      {tokens.length > 0 && (
        <ul className="mt-4 divide-y divide-subtle" aria-label="Tokens de ingestão">
          {tokens.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-fg">{t.name}</span>
                <span className="text-fg-muted">{t.projectName}</span>
                <code className="font-mono text-xs text-fg-muted">{t.tokenPrefix}…</code>
                <Badge tom={ESTADO[t.state].tom}>{ESTADO[t.state].texto}</Badge>
              </span>
              <span className="flex items-center gap-3 text-xs text-fg-muted">
                <span>expira em {new Date(t.expiresAt).toLocaleDateString("pt-BR")}</span>
                <span>{t.lastUsedAt ? `último uso ${new Date(t.lastUsedAt).toLocaleDateString("pt-BR")}` : "nunca usado"}</span>
                {t.state === "ACTIVE" && (
                  <Button variant="sutil" disabled={revogar.isPending} onClick={() => revogar.mutate(t.id)} aria-label={`Revogar o token ${t.name}`}>
                    Revogar
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
