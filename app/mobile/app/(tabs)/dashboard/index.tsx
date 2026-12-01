/**
 * Painel de indicadores do cliente: exposição atual por severidade, atividade semanal e etapas dos projetos.
 * Gráficos interativos (toque seleciona), entradas suaves e movimento reduzido respeitado.
 * Consumidor: aba inicial autenticada, com o mesmo recorte de acesso das consultas da API.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { skipToken, useQuery } from "@tanstack/react-query";
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { projectsApi } from "../../../src/api/projects.api";
import { exposureGraphApi } from "../../../src/api/exposure-graph.api";
import { metricsApi } from "../../../src/api/metrics.api";
import { ActivityChart } from "../../../src/components/dashboard/activity-chart";
import { DashboardCard, LoadSwap } from "../../../src/components/dashboard/dashboard-card";
import { ExposureDonut } from "../../../src/components/dashboard/exposure-donut";
import { ProjectPipeline } from "../../../src/components/dashboard/project-pipeline";
import { ActionButton, PageHeader, WorkspaceScreen } from "../../../src/components/workspace-ui";
import { SOFT_MOTION, useWorkspaceReducedMotion } from "../../../src/components/workspace-motion";
import { exposureOverview, projectsByStatus } from "../../../src/lib/dashboard";
import { lastFourWeeks, weeklyActivity } from "../../../src/lib/exposure-trend";
import { useAuthStore } from "../../../src/store/auth.store";
import { useAppTheme } from "../../../src/theme/use-app-theme";

const refreshHint = Platform.OS === "web" ? "Recarregue a página para tentar novamente." : "Puxe para atualizar.";
const readError = "Não foi possível carregar os dados. " + refreshHint;
const staleData = "Mostrando os últimos dados disponíveis. " + refreshHint;

export default function DashboardScreen() {
  const { workspace, ui } = useAppTheme();
  const name = useAuthStore((state) => state.user?.name?.trim().split(/\s+/)[0]) || "cliente";
  const [period, setPeriod] = useState(() => lastFourWeeks(new Date()));
  // Cada vez que a aba volta ao foco os gráficos se desenham de novo, em vez de aparecerem parados.
  const [replay, setReplay] = useState(0);
  useFocusEffect(useCallback(() => { setPeriod(lastFourWeeks(new Date())); setReplay((value) => value + 1); }, []));

  const projects = useQuery({ queryKey: ["projects"], queryFn: ({ signal }) => projectsApi.list(signal) });
  const exposure = useQuery({ queryKey: ["exposure-graph"], queryFn: ({ signal }) => exposureGraphApi.get(signal) });
  const overview = exposure.data ? exposureOverview(exposure.data.aplicacoes) : null;
  const application = overview?.mainApplication;
  const trend = useQuery({
    queryKey: ["metrics", "timeseries", application?.id, "week", period.from],
    queryFn: application
      ? ({ signal }) => metricsApi.weeklyTimeseries(application.id, period.from, period.to, signal)
      : skipToken,
  });
  const activity = trend.data?.granularidade === "week" ? weeklyActivity(period.weekStarts, trend.data.pontos) : null;

  function refresh() {
    const next = lastFourWeeks(new Date());
    setPeriod(next);
    void exposure.refetch();
    void projects.refetch();
    if (application && next.from === period.from) void trend.refetch();
  }

  // Sem aplicação ativa não há consulta de histórico: o cartão explica em vez de ficar carregando.
  const noApplication = exposure.isSuccess && !application;
  const activityPending = exposure.isPending || (!!application && trend.isPending);
  const activityFailed = exposure.isError || trend.isError || (!!trend.data && !activity);

  return <WorkspaceScreen onRefresh={refresh} refreshing={exposure.isRefetching || projects.isRefetching || trend.isRefetching}>
    <PageHeader account />
    <Greeting>
      <Text accessibilityRole="header" style={ui.title}>Olá, {name}<Text style={{ color: workspace.lavender }}>.</Text></Text>
      <Text style={ui.body}>Ações e riscos que merecem sua atenção.</Text>
    </Greeting>

    <DashboardCard title="Exposição atual" subtitle="Achados em aberto · todas as aplicações ativas" delay={60}>
      {exposure.isError && !overview ? <Notice text={readError} onRetry={() => { void exposure.refetch(); }} /> : <>
        {exposure.isError && <Notice text={staleData} />}
        <LoadSwap ready={!!overview} height={340} label="Carregando severidades">{overview && <ExposureDonut data={overview} replay={replay} />}</LoadSwap>
      </>}
    </DashboardCard>

    <DashboardCard title="Novos e resolvidos" subtitle={application ? `${application.name} · 4 semanas completas` : "4 semanas completas"} delay={140}>
      {noApplication ? <Notice text="Nenhuma aplicação ativa para acompanhar." />
        : activityFailed && !activity ? <Notice text={readError} onRetry={() => { void exposure.refetch(); void trend.refetch(); }} /> : <>
          {trend.isError && <Notice text={staleData} />}
          <LoadSwap ready={!!activity && !activityPending} height={330} label="Carregando histórico">{activity && <ActivityChart activity={activity} replay={replay} />}</LoadSwap>
        </>}
    </DashboardCard>

    <DashboardCard title="Projetos por etapa" delay={220}>
      {projects.isError && !projects.data ? <Notice text={readError} onRetry={() => { void projects.refetch(); }} /> : <>
        {projects.isError && <Notice text={staleData} />}
        <LoadSwap ready={!!projects.data} height={260} label="Carregando projetos">{projects.data && <ProjectPipeline counts={projectsByStatus(projects.data)} total={projects.data.length} replay={replay} />}</LoadSwap>
      </>}
    </DashboardCard>
  </WorkspaceScreen>;
}

function Notice({ text, onRetry }: { text: string; onRetry?: () => void }) {
  const { ui } = useAppTheme();
  return <View style={styles.notice}>
    <Text accessibilityLiveRegion="polite" style={ui.muted}>{text}</Text>
    {onRetry && <ActionButton label="Tentar novamente" onPress={onRetry} />}
  </View>;
}

function Greeting({ children }: { children: React.ReactNode }) {
  const reduced = useWorkspaceReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    progress.value = reduced ? 1 : withDelay(0, withTiming(1, SOFT_MOTION));
    return () => cancelAnimation(progress);
  }, [progress, reduced]);
  const style = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ translateY: (1 - progress.value) * 8 }] }));
  return <Animated.View style={[styles.greeting, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  greeting: { gap: 4 },
  notice: { gap: 12 },
});
