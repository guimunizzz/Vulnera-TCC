/**
 * dast-scan-detail-page.tsx
 *
 * Tela de acompanhamento de UM scan DAST. Enquanto QUEUED/RUNNING, faz
 * polling a cada 3s (encerra sozinho ao chegar num estado terminal) e mostra
 * BARRA DE PROGRESSO com percentual real, nome da fase e tempo decorrido —
 * sem isso, minutos de silêncio (spider + análise passiva do ZAP) parecem
 * travamento. Ao concluir, mostra os contadores por risco, a tabela de
 * findings (filtro + busca + linha expansível) e os dois botões de saída: PDF
 * client-side e relatório HTML original do ZAP.
 *
 * O percentual vem do backend (coluna `progress`), alimentado pela API do
 * OWASP ZAP fase a fase — não é estimativa de tempo. Quando o scan cai no
 * resultado simulado (demonstração escolhida explicitamente), a tela diz isso em
 * letras grandes: um resultado de demonstração não pode se passar por real
 * (docs/DAST-DOCKER-GAP.md §5).
 */

import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { dastApi } from "../lib/api/dast.api";
import { useApiError } from "../hooks/use-api-error";
import { Breadcrumb } from "../components/ui/navigation";
import { Button, LinkButton } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Alert } from "../components/ui/alert";
import { Badge, StatusBadge, SeverityBadge } from "../components/ui/badge";
import { Progress } from "../components/ui/progress";
import { useDastStatus } from "../components/dast/dast-status-banner";
import { EmptyState, ErrorState } from "../components/ui/empty-state";
import { ResourceLoadError, ResourceUnavailable } from "../components/ui/resource-unavailable";
import { getResourceFailure } from "../lib/resource-failure";
import { Skeleton } from "../components/ui/card";
import { downloadBlob } from "../lib/pdf/base";
import { generateDastReportPdf } from "../lib/pdf/dast-report";
import { beginAssistantFeedback } from "../lib/assistant-feedback";
import { DastTriageControls } from "../components/dast/dast-triage-controls";
import { DastPromoteDialog } from "../components/dast/dast-promote-dialog";
import { DastComparePanel } from "../components/dast/dast-compare-panel";
import { DastSensorStrip } from "../components/dast/dast-sensor-strip";
import {
  ACTIVE_DAST_STATUSES,
  DAST_RISK_LABELS,
  DAST_SENSOR_LABELS,
  severidadeCvss,
  DAST_TRIAGE_LABELS,
  DAST_TRIAGE_TONES,
  labelDaFase,
  type DastFinding,
  type DastRisk,
  type DastTriageStatus,
} from "../types/dast.types";
import { TABELA } from "../components/ui/table-estilos";

// O CyberGraph só é baixado quando a aba abre; o `three` do modo 3D, só quando a pessoa escolhe o 3D.
const CyberGraph = lazy(() => import("../features/security-graph/cyber-graph"));

function formatElapsed(totalSeconds: number): string {
  const min = Math.floor(totalSeconds / 60);
  const sec = totalSeconds % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function formatDuration(ms: number | null): string {
  if (ms == null) return "—";
  return formatElapsed(Math.round(ms / 1000));
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

const RISK_ORDER: Record<DastRisk, number> = { HIGH: 0, MEDIUM: 1, LOW: 2, INFO: 3 };
const RISK_TONE_CLASS: Record<DastRisk, string> = {
  HIGH: "text-severity-high-ink",
  MEDIUM: "text-severity-medium-ink",
  LOW: "text-severity-low-ink",
  INFO: "text-fg-muted",
};

function RiskCountCard({ risk, value }: { risk: DastRisk; value: number }) {
  return (
    <div className="flex flex-col gap-1 rounded-container border border-subtle bg-surface p-4">
      <span className="text-xs font-medium uppercase text-fg-muted">{DAST_RISK_LABELS[risk]}</span>
      <span className={`font-mono text-2xl font-bold ${RISK_TONE_CLASS[risk]}`} data-numeric>
        {value}
      </span>
    </div>
  );
}

function FindingRow({
  finding,
  expanded,
  onToggle,
  onPromote,
  simulated,
  onError,
}: {
  finding: DastFinding;
  expanded: boolean;
  onToggle: () => void;
  onPromote: () => void;
  simulated: boolean;
  onError: (mensagem: string | null) => void;
}) {
  const detailId = `finding-detalhe-${finding.id}`;
  const promovido = finding.promotedVulnerability;
  return (
    <>
      <tr className={TABELA.linha}>
        <td className="px-4 py-3">
          <SeverityBadge severidade={finding.risk} />
        </td>
        <td className="px-4 py-3 text-fg">
          {finding.title}
          {/* Origem fora do ZAP fica explícita: o mesmo tema (ex.: CSP) pode vir das duas fontes. */}
          {finding.sensorKey !== "zap" && (
            <Badge tom="acento" className="ml-2 align-middle normal-case" title={DAST_SENSOR_LABELS[finding.sensorKey] ?? finding.sensorKey}>
              sensor {finding.sensorKey}
            </Badge>
          )}
          {finding.cveId && (
            <Badge
              tom="atencao"
              className="ml-2 align-middle normal-case"
              title={finding.cvssVector ?? "CVSS ainda não consultado no NVD"}
            >
              {finding.cvssScore != null ? `CVSS ${finding.cvssScore.toFixed(1)} · ${severidadeCvss(finding.cvssScore)}` : "CVSS pendente"}
            </Badge>
          )}
        </td>
        {/* Coluna de triagem: é o que o pentester varre com os olhos pra saber
            o que ainda falta olhar, por isso vem antes da URL. */}
        <td className="px-4 py-3">
          <div className="flex flex-wrap items-center gap-1">
            <Badge tom={DAST_TRIAGE_TONES[finding.triageStatus]}>{DAST_TRIAGE_LABELS[finding.triageStatus]}</Badge>
            {promovido && (
              <Badge tom="acento" title="Já virou uma vulnerabilidade de projeto">
                promovido
              </Badge>
            )}
          </div>
        </td>
        <td className="max-w-xs truncate px-4 py-3 font-mono text-xs text-fg-muted" title={finding.url}>
          {finding.url}
        </td>
        <td className="px-4 py-3">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={detailId}
            onClick={onToggle}
            className="alvo-estendido rounded-control px-2 py-1 text-sm text-accent-ink hover:bg-hovered"
          >
            {expanded ? "Recolher" : "Detalhes"}
          </button>
        </td>
      </tr>
      {expanded && (
        <tr id={detailId} className="border-t border-subtle bg-inset">
          <td colSpan={5} className="px-4 py-4">
            {/* Ações primeiro: quem expandiu a linha quer decidir o que fazer
                com o achado, não reler a descrição. */}
            <div className="mb-4 flex flex-col gap-3">
              <DastTriageControls finding={finding} aoErro={onError} />
              <div className="flex flex-wrap items-center gap-2">
                {promovido ? (
                  <>
                    <LinkButton variant="secundario" size="sm" to={`/findings/${promovido.id}`}>
                      Abrir vulnerabilidade
                    </LinkButton>
                    <span className="text-xs text-fg-muted">
                      Promovido — severidade {promovido.severityFinal}, situação {promovido.status}.
                    </span>
                  </>
                ) : (
                  <>
                    <Button size="sm" onClick={onPromote} disabled={simulated}>
                      Promover para vulnerabilidade
                    </Button>
                    <span className="text-xs text-fg-muted">
                      {simulated ? "Achados de demonstração não podem virar vulnerabilidades reais." : "Leva este achado para um projeto, com evidências, comentários e relatório."}
                    </span>
                  </>
                )}
              </div>
            </div>

            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase text-fg-muted">URL</dt>
                <dd className="mt-1 break-all font-mono text-xs text-fg">{finding.url}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase text-fg-muted">Parâmetro</dt>
                <dd className="mt-1 font-mono text-xs text-fg">{finding.param ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase text-fg-muted">CWE</dt>
                <dd className="mt-1 text-fg">{finding.cweId ? `CWE-${finding.cweId}` : "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase text-fg-muted">WASC</dt>
                <dd className="mt-1 text-fg">{finding.wascId ?? "—"}</dd>
              </div>
              <div>
                {/* Veio da coluna da tabela, que virou "Triagem". */}
                <dt className="text-xs font-medium uppercase text-fg-muted">Confiança do ZAP</dt>
                <dd className="mt-1 font-mono text-xs text-fg">{finding.confidence}</dd>
              </div>
              {finding.triageNote && (
                <div>
                  <dt className="text-xs font-medium uppercase text-fg-muted">Nota da triagem</dt>
                  <dd className="mt-1 whitespace-pre-wrap text-sm text-fg">{finding.triageNote}</dd>
                </div>
              )}
              {finding.evidence && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase text-fg-muted">Evidência</dt>
                  <dd className="mt-1 whitespace-pre-wrap break-all rounded-control bg-canvas p-2 font-mono text-xs text-fg">
                    {finding.evidence}
                  </dd>
                </div>
              )}
              {finding.description && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase text-fg-muted">Descrição</dt>
                  <dd className="mt-1 whitespace-pre-wrap text-sm text-fg">{finding.description}</dd>
                </div>
              )}
              {finding.solution && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium uppercase text-fg-muted">Solução</dt>
                  <dd className="mt-1 whitespace-pre-wrap text-sm text-fg">{finding.solution}</dd>
                </div>
              )}
            </dl>
          </td>
        </tr>
      )}
    </>
  );
}

export function DastScanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const getErrorMessage = useApiError();
  const queryClient = useQueryClient();

  const [error, setError] = useState<string | null>(null);
  const [riskFilter, setRiskFilter] = useState<DastRisk | "">("");
  const [triageFilter, setTriageFilter] = useState<DastTriageStatus | "">("");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  // Aba ativa da área de resultado: a lista de achados ou o diff com uma
  // execução anterior. Comparação é uma pergunta diferente ("a correção
  // funcionou?") e merece o próprio espaço em vez de disputar a mesma tabela.
  // `?no=` vem do link da notificação de comentário no grafo (ADR-061): abre direto no CyberGraph.
  const [buscaDaUrl] = useSearchParams();
  const noDaUrl = buscaDaUrl.get("no");
  const [aba, setAba] = useState<"findings" | "comparacao" | "grafo">(noDaUrl ? "grafo" : "findings");
  const [findingParaPromover, setFindingParaPromover] = useState<DastFinding | null>(null);

  const scanQuery = useQuery({
    queryKey: ["dast", "scans", id],
    queryFn: () => dastApi.getById(id!),
    enabled: !!id,
    // 3s: mesma cadência com que o runner atualiza o percentual no banco.
    refetchInterval: (query) => {
      const failure = getResourceFailure(query.state.error);
      if (failure === "unavailable" || failure === "unauthorized") return false;
      return query.state.data && ACTIVE_DAST_STATUSES.includes(query.state.data.status) ? 3000 : false;
    },
  });

  const scan = scanQuery.isSuccess ? scanQuery.data : undefined;
  const isActive = !!scan && ACTIVE_DAST_STATUSES.includes(scan.status);

  // Só pra descobrir a posição na fila deste scan — quando ele ainda não
  // ganhou vaga, "5%" não explica nada e "2º da fila" explica tudo.
  const statusQuery = useDastStatus(isActive);
  const posicaoNaFila = statusQuery.data?.queued.find((q) => q.scanId === id)?.position ?? null;

  const findingsQuery = useQuery({
    queryKey: ["dast", "scans", id, "findings"],
    queryFn: () => dastApi.listFindings(id!),
    enabled: !!id && scan?.status === "COMPLETED",
  });

  // Status de cada sensor (ZAP + passivos). Scans anteriores aos sensores devolvem lista vazia.
  const sensorsQuery = useQuery({
    queryKey: ["dast", "scans", id, "sensors"],
    queryFn: () => dastApi.listSensors(id!),
    enabled: !!id && scan?.status === "COMPLETED",
  });
  const assetsQuery = useQuery({
    queryKey: ["dast", "scans", id, "assets"],
    queryFn: () => dastApi.listAssets(id!),
    enabled: !!id && scan?.status === "COMPLETED",
  });

  // Tempo decorrido — tique próprio de 1s, independente do polling de 5s do
  // status (senão o cronômetro andaria "aos pulos" de 5 em 5 segundos).
  // Deps propositalmente restritas a startedAt/isActive — o polling de 5s
  // troca a referência de `scan` inteiro a cada tick sem mudar `startedAt`;
  // incluir `scan` reiniciaria o interval a cada refetch à toa.
  useEffect(() => {
    if (!scan || !isActive) return;
    const startedAt = scan.startedAt ? new Date(scan.startedAt).getTime() : Date.now();
    const tick = () => setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scan?.startedAt, isActive]);

  const cancelMutation = useMutation({
    mutationFn: () => dastApi.cancel(id!),
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: ["dast", "scans", id] });
    },
    onError: (err: unknown) => setError(getErrorMessage(err)),
  });

  const filteredFindings = useMemo(() => {
    if (!findingsQuery.data) return [];
    const term = search.trim().toLowerCase();
    return findingsQuery.data
      .filter(
        (f) =>
          (!riskFilter || f.risk === riskFilter) &&
          (!triageFilter || f.triageStatus === triageFilter) &&
          (!term || f.title.toLowerCase().includes(term)),
      )
      .sort((a, b) => RISK_ORDER[a.risk] - RISK_ORDER[b.risk]);
  }, [findingsQuery.data, riskFilter, triageFilter, search]);

  // Quantos ainda não foram olhados — é o número que diz se a revisão acabou.
  const porTriar = useMemo(
    () => (findingsQuery.data ?? []).filter((f) => f.triageStatus === "NEW").length,
    [findingsQuery.data],
  );

  // O diálogo lê o finding da lista viva (não da cópia congelada no clique):
  // sem isso, promover deixaria o diálogo mostrando o estado anterior até
  // fechar e reabrir.
  const findingDoDialogo = useMemo(
    () => findingsQuery.data?.find((f) => f.id === findingParaPromover?.id) ?? findingParaPromover,
    [findingsQuery.data, findingParaPromover],
  );

  // Do CyberGraph para a lista: limpa os filtros (que poderiam esconder o
  // finding), abre a linha dele e a traz para a tela, onde ficam triagem e promoção.
  function verNaLista(findingId: string): void {
    setRiskFilter("");
    setTriageFilter("");
    setSearch("");
    setExpandedId(findingId);
    setAba("findings");
    window.setTimeout(() => {
      document.getElementById(`finding-detalhe-${findingId}`)?.scrollIntoView({ block: "center" });
    }, 0);
  }

  async function handleDownloadPdf(): Promise<void> {
    if (!id) return;
    const feedback = beginAssistantFeedback();
    setIsGeneratingPdf(true);
    setError(null);
    try {
      const data = await dastApi.getReportData(id);
      const blob = await generateDastReportPdf(data);
      const fileName = `dast-${slugify(data.scan.targetUrl)}-${new Date().toISOString().slice(0, 10)}.pdf`;
      downloadBlob(blob, fileName);
      feedback("report-ready");
    } catch (err) {
      feedback("operation-error");
      setError(getErrorMessage(err));
    } finally {
      setIsGeneratingPdf(false);
    }
  }

  if (scanQuery.isLoading) {
    return (
      <div>
        <Breadcrumb itens={[{ rotulo: "DAST", para: "/dast" }, { rotulo: "Carregando..." }]} />
        <div className="mt-6 flex flex-col gap-2" aria-busy="true">
          <span className="sr-only">Carregando scan</span>
          <Skeleton className="h-8 w-[16rem] bg-inset" />
          <Skeleton className="h-24 w-full bg-inset" />
        </div>
      </div>
    );
  }

  const failure = getResourceFailure(scanQuery.error);
  if (failure === "unavailable") return <ResourceUnavailable backTo="/dast" backLabel="Voltar para DAST" />;
  if (failure) return <ResourceLoadError failure={failure} onRetry={() => void scanQuery.refetch()} />;
  if (!scan) return <ResourceUnavailable backTo="/dast" backLabel="Voltar para DAST" />;

  return (
    <div>
      <Breadcrumb itens={[{ rotulo: "DAST", para: "/dast" }, { rotulo: scan.targetUrl }]} />

      <div data-ops-hero="dast" className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-2 font-mono text-xs uppercase tracking-[0.14em] text-accent-ink">Execução DAST</p>
          <h1 className="break-all text-2xl font-bold text-fg">{scan.targetUrl}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <StatusBadge status={scan.status} />
            {scan.simulated && (
              <Badge tom="atencao" title="Resultado gerado sem executar o OWASP ZAP">
                resultado simulado
              </Badge>
            )}
            <span className="text-sm text-fg-muted">Duração: {formatDuration(scan.durationMs)}</span>
          </div>
        </div>

        <div className="flex gap-2">
          {isActive && (
            <Button variant="destrutivo" onClick={() => cancelMutation.mutate()} disabled={cancelMutation.isPending}>
              {cancelMutation.isPending ? "Parando..." : "Parar"}
            </Button>
          )}
          {scan.status === "COMPLETED" && (
            <>
              <Button onClick={handleDownloadPdf} disabled={isGeneratingPdf}>
                {isGeneratingPdf ? "Gerando PDF..." : "Baixar PDF"}
              </Button>
              <LinkButton
                variant="secundario"
                to={`/dast/scans/${scan.id}/report`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Ver relatório do ZAP
              </LinkButton>
            </>
          )}
        </div>
      </div>

      {error && (
        <Alert tom="perigo" className="mt-4" aoFechar={() => setError(null)}>
          {error}
        </Alert>
      )}

      {isActive && (
        <div data-ops-surface data-scan-active className="mt-4 rounded-container border border-subtle bg-surface p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-medium text-fg">
              {posicaoNaFila ? `Aguardando vaga — ${posicaoNaFila}º da fila` : labelDaFase(scan.phase)}
            </h2>
            <span className="font-mono text-sm text-fg-muted" data-numeric>
              Tempo decorrido: {formatElapsed(elapsedSeconds)}
            </span>
          </div>

          <Progress
            className="mt-3"
            valor={scan.progress}
            rotulo="Progresso do scan"
            textoDoValor={`${scan.progress}% — ${labelDaFase(scan.phase)}`}
            mostrarValor
          />

          <p className="mt-3 text-sm text-fg-muted">
            {posicaoNaFila
              ? "Rodamos no máximo alguns scans ao mesmo tempo para não sobrecarregar a máquina. Este começa sozinho assim que uma vaga liberar — pode deixar a tela aberta."
              : "O spider do ZAP descobre URLs e recursos do alvo, e a análise passiva avalia as respostas. O rastreamento tradicional não executa JavaScript; formulários e testes ativos estão desativados. Consultas ao ZAP são repetidas quando há falha transitória. Esta tela atualiza sozinha."}
          </p>
        </div>
      )}

      {scan.status === "COMPLETED" && scan.simulated && (
        <Alert tom="atencao" className="mt-4" titulo="Estes achados são de demonstração, não do seu alvo">
          {scan.warningMessage ??
            "Você escolheu uma demonstração. O OWASP ZAP não foi executado e estes achados são fictícios."}
        </Alert>
      )}

      {/* Real concluído com ressalva (ex.: um sensor não conseguiu medir): o resultado vale, mas incompleto. */}
      {scan.status === "COMPLETED" && !scan.simulated && scan.warningMessage && (
        <Alert tom="atencao" className="mt-4" titulo="Análise concluída com avisos">
          {scan.warningMessage}
        </Alert>
      )}

      {scan.status === "FAILED" && (
        <Alert tom="perigo" className="mt-4" titulo="A análise não pôde ser concluída">
          {/* O código técnico (ex.: TARGET_ACCESS_FAILED) fica no banco e no log; a pessoa lê só o motivo. */}
          {scan.errorMessage?.replace(/^[A-Z][A-Z0-9_]+:\s*/, "") ||
            "Erro desconhecido. Confira se o endereço está acessível a partir do servidor do Vulnera e tente de novo."}
        </Alert>
      )}

      {scan.status === "CANCELLED" && (
        <Alert tom="atencao" className="mt-4">
          Este scan foi cancelado{scan.errorMessage ? `: ${scan.errorMessage}` : "."}
        </Alert>
      )}

      {scan.status === "COMPLETED" && (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <RiskCountCard risk="HIGH" value={scan.alertsHigh} />
            <RiskCountCard risk="MEDIUM" value={scan.alertsMedium} />
            <RiskCountCard risk="LOW" value={scan.alertsLow} />
            <RiskCountCard risk="INFO" value={scan.alertsInfo} />
          </div>

          <DastSensorStrip sensores={sensorsQuery.data ?? []} findings={findingsQuery.data ?? []} />

          {/* Abas: "achados" é a lista de sempre; "comparação" responde se a
              correção funcionou. São perguntas diferentes — juntar as duas na
              mesma tela deixaria as duas piores. */}
          <div className="mt-6 flex gap-1 border-b border-subtle" role="tablist" aria-label="Resultado do scan">
            {(
              [
                ["findings", `Achados (${findingsQuery.data?.length ?? 0})`],
                ["comparacao", "Comparar com execução anterior"],
                ["grafo", "CyberGraph"],
              ] as const
            ).map(([chave, rotulo]) => (
              <button
                key={chave}
                disabled={scan.simulated && chave === "comparacao"}
                type="button"
                role="tab"
                aria-selected={aba === chave}
                onClick={() => setAba(chave)}
                className={`alvo-estendido -mb-px border-b-2 px-4 py-2 text-sm font-medium ${
                  aba === chave
                    ? "border-accent text-accent-ink"
                    : "border-transparent text-fg-muted hover:text-fg"
                }`}
              >
                {rotulo}
              </button>
            ))}
          </div>

          {aba === "comparacao" && <DastComparePanel scanId={scan.id} />}

          {aba === "grafo" && findingsQuery.data && (
            <Suspense fallback={<Skeleton className="mt-4 h-[28rem] w-full bg-inset" />}>
              <CyberGraph
                scanId={scan.id}
                noInicial={noDaUrl}
                targetUrl={scan.targetUrl}
                findings={findingsQuery.data}
                sensores={sensorsQuery.data ?? []}
                ativos={assetsQuery.data ?? []}
                aoVerNaLista={verNaLista}
              />
            </Suspense>
          )}

          {aba === "findings" && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value as DastRisk | "")}
              className="h-touch rounded-control border border-default bg-surface px-3 text-sm text-fg"
              aria-label="Filtrar por risco"
            >
              <option value="">Todos os riscos</option>
              <option value="HIGH">{DAST_RISK_LABELS.HIGH}</option>
              <option value="MEDIUM">{DAST_RISK_LABELS.MEDIUM}</option>
              <option value="LOW">{DAST_RISK_LABELS.LOW}</option>
              <option value="INFO">{DAST_RISK_LABELS.INFO}</option>
            </select>
            <select
              value={triageFilter}
              onChange={(e) => setTriageFilter(e.target.value as DastTriageStatus | "")}
              className="h-touch rounded-control border border-default bg-surface px-3 text-sm text-fg"
              aria-label="Filtrar por situação da triagem"
            >
              <option value="">Toda a triagem</option>
              <option value="NEW">{DAST_TRIAGE_LABELS.NEW}</option>
              <option value="CONFIRMED">{DAST_TRIAGE_LABELS.CONFIRMED}</option>
              <option value="FALSE_POSITIVE">{DAST_TRIAGE_LABELS.FALSE_POSITIVE}</option>
              <option value="ACCEPTED_RISK">{DAST_TRIAGE_LABELS.ACCEPTED_RISK}</option>
            </select>
            <Input
              placeholder="Buscar por título..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-sm"
              aria-label="Buscar findings por título"
            />
            {/* Atalho pro estado que o pentester mais quer ver: o que falta. */}
            {porTriar > 0 && (
              <Button
                variant={triageFilter === "NEW" ? "primario" : "secundario"}
                size="sm"
                onClick={() => setTriageFilter(triageFilter === "NEW" ? "" : "NEW")}
              >
                {porTriar} por triar
              </Button>
            )}
          </div>
          )}

          {aba === "findings" && findingsQuery.isLoading && (
            <div className="mt-4 flex flex-col gap-2" aria-busy="true">
              <span className="sr-only">Carregando findings</span>
              <Skeleton className="h-10 w-full bg-inset" />
              <Skeleton className="h-10 w-full bg-inset" />
            </div>
          )}

          {aba === "findings" && findingsQuery.isError && (
            <ErrorState className="mt-4" titulo="Não foi possível carregar os findings" aoTentarNovamente={() => findingsQuery.refetch()} />
          )}

          {aba === "findings" && !findingsQuery.isLoading && !findingsQuery.isError && filteredFindings.length === 0 && (
            <EmptyState
              className="mt-4"
              titulo={(findingsQuery.data?.length ?? 0) === 0 ? "Nenhum achado neste scan" : "Nenhum achado com esse filtro"}
              descricao={
                (findingsQuery.data?.length ?? 0) === 0
                  ? "O ZAP não encontrou nenhum alerta dentro do escopo do alvo."
                  : "Ajuste a busca ou os filtros de risco e triagem."
              }
            />
          )}

          {aba === "findings" && filteredFindings.length > 0 && (
            <div className="mt-4 overflow-x-auto rounded-container border border-subtle">
              <table className="w-full text-left text-sm">
                <thead className={TABELA.cabecalho}>
                  <tr>
                    <th className="px-4 py-3 font-medium">Risco</th>
                    <th className="px-4 py-3 font-medium">Título</th>
                    {/* Substituiu "Confiança", que passou pro detalhe expandido:
                        numa varredura da lista, saber o que já foi analisado
                        vale mais do que o grau de confiança do ZAP. */}
                    <th className="px-4 py-3 font-medium">Triagem</th>
                    <th className="px-4 py-3 font-medium">URL</th>
                    <th className="px-4 py-3 font-medium">
                      <span className="sr-only">Expandir</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFindings.map((finding) => (
                    <FindingRow
                      key={finding.id}
                      finding={finding}
                      expanded={expandedId === finding.id}
                      onToggle={() => setExpandedId(expandedId === finding.id ? null : finding.id)}
                      simulated={scan.simulated}
                      onPromote={() => setFindingParaPromover(finding)}
                      onError={setError}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <DastPromoteDialog
        finding={findingDoDialogo}
        aberto={!!findingParaPromover}
        aoFechar={() => setFindingParaPromover(null)}
      />
    </div>
  );
}
