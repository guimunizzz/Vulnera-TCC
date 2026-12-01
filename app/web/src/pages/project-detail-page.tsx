import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { projectsApi } from "../lib/api/projects.api";
import { getResourceFailure } from "../lib/resource-failure";
import { ResourceLoadError, ResourceUnavailable } from "../components/ui/resource-unavailable";
import { applicationsApi } from "../lib/api/applications.api";
import { projectMembersApi } from "../lib/api/project-members.api";
import { usersApi } from "../lib/api/users.api";
import { reportsApi } from "../lib/api/reports.api";
import { useApiError } from "../hooks/use-api-error";
import { useFindings } from "../hooks/use-findings";
import { useAuthStore } from "../store/auth.store";
import { useCompanyName } from "../hooks/use-company-name";
import { FindingsTable } from "../components/findings/findings-table";
import { Breadcrumb } from "../components/ui/navigation";
import { StatusBadge } from "../components/ui/badge";
import { Button, LinkButton } from "../components/ui/button";
import { Alert } from "../components/ui/alert";
import { Card } from "../components/ui/card";
import { cn } from "../lib/cn";
import { downloadBlob } from "../lib/pdf/base";
import { generateExecutivePdf } from "../lib/pdf/executive";
import { generateTechnicalPdf } from "../lib/pdf/technical";
import { beginAssistantFeedback } from "../lib/assistant-feedback";
import type { ProjectStatus } from "../types/project.types";
import type { ReportType } from "../types/report.types";
import { TABELA } from "../components/ui/table-estilos";
import { codeImportsApi } from "../lib/api/code-imports.api";
import { CodeImportsTable } from "../components/code-imports/code-imports-table";
import { CodeImportDialog } from "../components/code-imports/code-import-dialog";
import { AjudaImportacao } from "../components/code-imports/code-import-help";
import { EmptyState } from "../components/ui/empty-state";

const REPORT_TYPE_LABELS: Record<ReportType, string> = { EXECUTIVE: "Executivo", TECHNICAL: "Técnico" };
const REPORT_READY_STATUSES: ProjectStatus[] = ["IN_REVIEW", "COMPLETED"];

/** Nome de arquivo seguro pro PDF baixado — sem acento/espaço, evita problema em alguns SOs. */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // remove diacríticos isolados pelo NFD (á → a + ´)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const ALLOWED_TRANSITIONS: Record<ProjectStatus, ProjectStatus[]> = {
  PENDING: ["IN_PROGRESS"],
  IN_PROGRESS: ["IN_REVIEW"],
  IN_REVIEW: ["COMPLETED", "IN_PROGRESS"],
  COMPLETED: [],
};

const TRANSITION_LABELS: Partial<Record<ProjectStatus, Partial<Record<ProjectStatus, string>>>> = {
  PENDING: { IN_PROGRESS: "Iniciar análise" },
  IN_PROGRESS: { IN_REVIEW: "Enviar para revisão" },
  IN_REVIEW: { COMPLETED: "Concluir projeto", IN_PROGRESS: "Voltar para andamento" },
};

const ANALYSIS_LEVEL_LABELS: Record<string, string> = {
  BASIC: "Básico",
  INTERMEDIATE: "Intermediário",
  ADVANCED: "Avançado",
};

type Tab = "overview" | "findings" | "code" | "reports";

const TAB_LABELS: Record<Tab, string> = {
  overview: "Visão geral",
  findings: "Findings",
  code: "SAST/SCA",
  reports: "Relatórios",
};

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<Tab>("overview");
  const [error, setError] = useState<string | null>(null);
  const [selectedPentesterId, setSelectedPentesterId] = useState("");
  const [generatingType, setGeneratingType] = useState<ReportType | null>(null);
  const [importingCode, setImportingCode] = useState(false);

  const role = useAuthStore((s) => s.user?.role);
  const getErrorMessage = useApiError();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const projectQuery = useQuery({
    queryKey: ["projects", id],
    queryFn: () => projectsApi.getById(id!),
    enabled: !!id,
  });
  const project = projectQuery.data;
  const authorized = projectQuery.isSuccess && Boolean(project);

  const { data: application } = useQuery({
    queryKey: ["applications", project?.applicationId],
    queryFn: () => applicationsApi.getById(project!.applicationId),
    enabled: authorized && !!project?.applicationId && role !== "PENTESTER",
  });

  const { data: members } = useQuery({
    queryKey: ["projects", id, "members"],
    queryFn: () => projectMembersApi.list(id!),
    enabled: authorized,
  });

  const { data: users } = useQuery({
    queryKey: ["users"],
    queryFn: usersApi.list,
    enabled: authorized && role === "ADMIN",
  });

  // O contador de críticos em aberto no cabeçalho aparece em TODAS as abas,
  // então não pode depender da tabela de findings estar montada. É uma busca
  // própria de `pageSize=1` — só o `total` interessa, e a contagem é feita no
  // banco (antes, a página baixava todos os findings do projeto pra isto).
  const paramsCriticos = useMemo(() => {
    const params = new URLSearchParams({ severity: "CRITICAL", status: "OPEN,IN_PROGRESS,FIXED", pageSize: "1" });
    if (id) params.set("projectId", id);
    return params;
  }, [id]);
  const criticos = useFindings(paramsCriticos, authorized);
  const criticalOpenCount = criticos.dados?.pagination.total ?? 0;

  const companyName = useCompanyName(authorized ? project?.companyId : undefined, authorized);

  const userName = (userId: string): string => users?.find((u) => u.id === userId)?.name ?? userId;
  const pentesterCandidates = (users ?? []).filter(
    (u) => u.role === "PENTESTER" && !members?.some((m) => m.userId === u.id),
  );

  const transitionMutation = useMutation({
    mutationFn: (toStatus: ProjectStatus) => projectsApi.transition(id!, toStatus),
    onSuccess: () => {
      // O status também aparece no portfólio e nos filtros das outras telas.
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      setError(null);
    },
    onError: (err: unknown) => setError(getErrorMessage(err)),
  });

  const addMemberMutation = useMutation({
    mutationFn: (userId: string) => projectMembersApi.add(id!, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects", id, "members"] });
      setSelectedPentesterId("");
      setError(null);
    },
    onError: (err: unknown) => setError(getErrorMessage(err)),
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId: string) => projectMembersApi.remove(id!, userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["projects", id, "members"] }),
    onError: (err: unknown) => setError(getErrorMessage(err)),
  });

  const projectReady = !!project && REPORT_READY_STATUSES.includes(project.status);

  const reportHistoryQuery = useQuery({
    queryKey: ["reports", "byProject", id],
    queryFn: () => reportsApi.listByProject(id!),
    enabled: authorized && tab === "reports",
  });
  const reportHistory = reportHistoryQuery.data;

  // Fluxo client-side (ADR-003): busca o JSON consolidado → desenha o PDF
  // com pdf-lib inteiramente no browser → baixa via Blob → só DEPOIS
  // registra o metadado no servidor. O servidor nunca vê o PDF em si.
  const generateReportMutation = useMutation({
    mutationFn: async (type: ReportType) => {
      const feedback = beginAssistantFeedback();
      setGeneratingType(type);
      const data = await reportsApi.getReportData(id!);
      const blob = type === "EXECUTIVE" ? await generateExecutivePdf(data) : await generateTechnicalPdf(data);
      const fileName = `relatorio-${type === "EXECUTIVE" ? "executivo" : "tecnico"}-${slugify(project?.name ?? id!)}.pdf`;
      downloadBlob(blob, fileName);
      await reportsApi.create(id!, type);
      feedback("report-ready");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reports", "byProject", id] });
      setError(null);
    },
    onError: (err: unknown) => setError(getErrorMessage(err)),
    onSettled: () => setGeneratingType(null),
  });

  const projectFailure = getResourceFailure(projectQuery.error);
  const failure = projectFailure ?? (tab === "reports" ? getResourceFailure(reportHistoryQuery.error) : null);
  if (failure === "unavailable" || !id) {
    return <ResourceUnavailable backTo="/projects" backLabel="Voltar para projetos" />;
  }
  if (failure) {
    return <ResourceLoadError failure={failure} onRetry={() => {
      if (projectFailure) void projectQuery.refetch();
      else void reportHistoryQuery.refetch();
    }} />;
  }
  if (!authorized || !project) {
    return <p className="text-fg-muted">Carregando...</p>;
  }

  const transitions = ALLOWED_TRANSITIONS[project.status];
  const canTransition = role !== "CLIENT";

  return (
    <div>
      <Breadcrumb
        itens={[
          { rotulo: companyName ?? "Empresa" },
          { rotulo: application?.name ?? "Aplicação" },
          { rotulo: project.name },
        ]}
      />

      <div data-ops-hero="project" className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-2 font-mono text-xs uppercase tracking-[0.14em] text-accent-ink">Pipeline de avaliação</p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="min-w-0 break-words text-2xl font-bold text-fg">{project.name}</h1>
            <StatusBadge status={project.status} />
            {criticalOpenCount > 0 && (
              <span className="rounded-full bg-severity-critical/20 px-3 py-1 text-xs font-medium text-severity-critical-ink">
                {criticalOpenCount} crítico{criticalOpenCount > 1 ? "s" : ""} aberto{criticalOpenCount > 1 ? "s" : ""}
              </span>
            )}
          </div>
          <p className="mt-1 text-fg-muted">
            {project.analysisType} · {ANALYSIS_LEVEL_LABELS[project.analysisLevel] ?? project.analysisLevel}
          </p>
        </div>

        {canTransition && transitions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {transitions.map((toStatus) => (
              <Button
                key={toStatus}
                variant={toStatus === "IN_PROGRESS" && project.status === "IN_REVIEW" ? "secundario" : "primario"}
                onClick={() => transitionMutation.mutate(toStatus)}
                disabled={transitionMutation.isPending}
              >
                {TRANSITION_LABELS[project.status]?.[toStatus] ?? toStatus}
              </Button>
            ))}
          </div>
        )}
      </div>

      {error && <Alert className="mt-4">{error}</Alert>}

      <div className="mt-6 flex gap-1 border-b border-subtle">
        {/* SAST/SCA (ADR-052) só para quem pode importar/triar: CLIENT não vê achado não triado. */}
        {(["overview", "findings", ...(role !== "CLIENT" ? (["code"] as Tab[]) : []), "reports"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "border-b-2 border-transparent px-4 py-2 text-sm text-fg-muted transition-colors hover:text-fg",
              tab === t && "border-accent text-fg",
            )}
          >
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Card titulo="Metadados">
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-fg-muted">Remediação incluída</dt>
                <dd className="text-fg">{project.hasRemediation ? "Sim" : "Não"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-fg-muted">Solicitado em</dt>
                <dd className="text-fg">{new Date(project.requestedAt).toLocaleDateString("pt-BR")}</dd>
              </div>
              {project.startedAt && (
                <div className="flex justify-between">
                  <dt className="text-fg-muted">Iniciado em</dt>
                  <dd className="text-fg">{new Date(project.startedAt).toLocaleDateString("pt-BR")}</dd>
                </div>
              )}
              {project.closedAt && (
                <div className="flex justify-between">
                  <dt className="text-fg-muted">Concluído em</dt>
                  <dd className="text-fg">{new Date(project.closedAt).toLocaleDateString("pt-BR")}</dd>
                </div>
              )}
              {project.scopeIn && (
                <div>
                  <dt className="text-fg-muted">Escopo</dt>
                  <dd className="text-fg">{project.scopeIn}</dd>
                </div>
              )}
              {project.scopeOut && (
                <div>
                  <dt className="text-fg-muted">Fora de escopo</dt>
                  <dd className="text-fg">{project.scopeOut}</dd>
                </div>
              )}
            </dl>
          </Card>

          <Card titulo="Pentesters atribuídos">
            {members?.length === 0 && <p className="text-sm text-fg-muted">Nenhum pentester atribuído ainda.</p>}

            <ul className="flex flex-col gap-2">
              {members?.map((member) => (
                <li key={member.id} className="flex items-center justify-between rounded-control bg-surface px-3 py-2 text-sm">
                  <span className="min-w-0 break-words text-fg">{member.userName}</span>
                  {role === "ADMIN" && (
                    <button
                      onClick={() => removeMemberMutation.mutate(member.userId)}
                      className="text-severity-critical-ink hover:underline"
                    >
                      Remover
                    </button>
                  )}
                </li>
              ))}
            </ul>

            {role === "ADMIN" && (
              <div className="mt-4 flex gap-2">
                <select
                  value={selectedPentesterId}
                  onChange={(e) => setSelectedPentesterId(e.target.value)}
                  className="flex-1 rounded-control border border-subtle bg-surface px-3 py-2 text-sm text-fg"
                >
                  <option value="">Selecione um pentester...</option>
                  {pentesterCandidates.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
                <Button
                  variant="secundario"
                  disabled={!selectedPentesterId || addMemberMutation.isPending}
                  onClick={() => addMemberMutation.mutate(selectedPentesterId)}
                >
                  Adicionar
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* A aba não tem mais implementação própria de listagem: usa o
          componente canônico com o projeto travado. Ver ADR-028 — a tabela
          antiga daqui era a segunda implementação que esta entrega removeu. */}
      {tab === "findings" && (
        <div className="mt-6">
          <FindingsTable
            lockedFilters={{ projectId: id! }}
            hiddenFields={["projeto", "empresa", "aplicacao"]}
            hiddenColumns={["project", "company", "application"]}
            syncToUrl={false}
            exportavelExcel
            onSelect={(findingId) => navigate(`/findings/${findingId}`)}
            acoes={
              role !== "CLIENT" ? (
                <LinkButton to={`/projects/${project.id}/findings/new`}>Novo finding</LinkButton>
              ) : undefined
            }
          />
        </div>
      )}

      {tab === "code" && role !== "CLIENT" && <ProjectCodeImports projectId={project.id} projectName={project.name} aoImportar={() => setImportingCode(true)} />}
      {/* Montado só quando aberto: a página do projeto não paga o diálogo de quem nunca importa. */}
      {role !== "CLIENT" && importingCode && (
        <CodeImportDialog aberto={importingCode} aoFechar={() => setImportingCode(false)} projetoFixo={{ id: project.id, name: project.name }} />
      )}

      {tab === "reports" && (
        <div className="mt-6">
          {!projectReady && (
            <div className="rounded-container border border-subtle p-8 text-center text-fg-muted">
              Relatórios ficam disponíveis quando o projeto está em revisão ou concluído (RN18). Status atual:{" "}
              <StatusBadge status={project.status} />.
            </div>
          )}

          {projectReady && (
            <>
              <div className="flex flex-wrap gap-3">
                <Button
                  disabled={generateReportMutation.isPending}
                  onClick={() => generateReportMutation.mutate("EXECUTIVE")}
                >
                  {generatingType === "EXECUTIVE" ? "Gerando PDF..." : "Gerar PDF Executivo"}
                </Button>
                <Button
                  variant="secundario"
                  disabled={generateReportMutation.isPending}
                  onClick={() => generateReportMutation.mutate("TECHNICAL")}
                >
                  {generatingType === "TECHNICAL" ? "Gerando PDF..." : "Gerar PDF Técnico"}
                </Button>
              </div>
              <p className="mt-2 text-xs text-fg-muted">
                O PDF é montado no seu navegador a partir dos dados atuais do projeto — nada é enviado ao servidor
                além do registro de que o relatório foi gerado.
              </p>

              <h2 className="mt-8 mb-3 font-semibold text-fg">Histórico de gerações</h2>
              {reportHistoryQuery.isLoading && <p className="text-sm text-fg-muted">Carregando relatórios...</p>}
              {!reportHistoryQuery.isLoading && (!reportHistory || reportHistory.length === 0) && (
                <p className="text-sm text-fg-muted">Nenhum relatório gerado ainda.</p>
              )}
              {reportHistory && reportHistory.length > 0 && (
                <div className="overflow-hidden rounded-container border border-subtle">
                  <table className="w-full text-left text-sm">
                    <thead className={TABELA.cabecalho}>
                      <tr>
                        <th className="px-4 py-3 font-medium">Título</th>
                        <th className="px-4 py-3 font-medium">Tipo</th>
                        <th className="px-4 py-3 font-medium">Gerado por</th>
                        <th className="px-4 py-3 font-medium">Data</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportHistory.map((report) => (
                        <tr key={report.id} className={TABELA.linha}>
                          <td className="px-4 py-3 text-fg">{report.title}</td>
                          <td className="px-4 py-3 text-fg-muted">{REPORT_TYPE_LABELS[report.type]}</td>
                          <td className="px-4 py-3 text-fg-muted">{userName(report.generatedBy)}</td>
                          <td className="px-4 py-3 text-fg-muted">
                            {new Date(report.createdAt).toLocaleString("pt-BR")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** Aba SAST/SCA do projeto (ADR-052): as importações dele, com atalho para importar. */
function ProjectCodeImports({ projectId, projectName, aoImportar }: { projectId: string; projectName: string; aoImportar: () => void }) {
  const importsQuery = useQuery({
    queryKey: ["code-imports", "project", projectId],
    queryFn: () => codeImportsApi.list(projectId),
  });
  const imports = importsQuery.data ?? [];

  return (
    <div className="mt-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-fg-muted">
          Relatórios de análise de código (SARIF) e de dependências (SBOM CycloneDX) importados para {projectName}. Cada
          importação é comparada com a anterior da mesma ferramenta.
        </p>
        <div className="flex items-center gap-2">
          <AjudaImportacao aoImportar={aoImportar} />
          <Button onClick={aoImportar}>Importar relatório</Button>
        </div>
      </div>
      {importsQuery.isLoading && <p className="text-sm text-fg-muted">Carregando importações...</p>}
      {importsQuery.isError && <Alert tom="perigo">Não foi possível carregar as importações deste projeto.</Alert>}
      {importsQuery.isSuccess && imports.length === 0 && (
        <EmptyState
          titulo="Nenhum relatório importado neste projeto"
          descricao="Importe o SARIF do Semgrep/CodeQL/Trivy ou o SBOM CycloneDX gerado na pipeline da aplicação."
          acao={<Button onClick={aoImportar}>Importar relatório</Button>}
        />
      )}
      {imports.length > 0 && <CodeImportsTable imports={imports} mostrarProjeto={false} />}
    </div>
  );
}
