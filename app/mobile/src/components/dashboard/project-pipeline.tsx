/**
 * Projetos por etapa: barras que crescem em sequência e uma seleção por toque que destaca a etapa e
 * mostra a participação dela, enquanto as outras recuam. Consumido pela tela do Painel.
 */
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { shareLabel } from "../../lib/chart-geometry";
import type { projectsByStatus } from "../../lib/dashboard";
import { haptics } from "../../lib/haptics";
import { FONT_FAMILY } from "../../theme/tokens";
import { useAppTheme } from "../../theme/use-app-theme";
import { SoftPressable, useWorkspaceReducedMotion } from "../workspace-motion";
import { AnimatedCount } from "./animated-count";
import { SELECT_MOTION, useReveal } from "./use-reveal";

type Counts = ReturnType<typeof projectsByStatus>;

function Row({ label, count, total, color, index, reveal, selected, dimmed, onPress, replay }: {
  label: string; count: number; total: number; color: string; index: number; reveal: SharedValue<number>;
  selected: boolean; dimmed: boolean; onPress: () => void; replay: number;
}) {
  const { workspace, ui } = useAppTheme();
  const reduced = useWorkspaceReducedMotion();
  const on = useSharedValue(0);
  const recede = useSharedValue(0);
  useEffect(() => {
    on.value = withTiming(selected ? 1 : 0, SELECT_MOTION);
    recede.value = withTiming(dimmed ? 1 : 0, SELECT_MOTION);
  }, [selected, dimmed, on, recede]);
  const share = total > 0 ? count / total : 0;
  // Cada barra começa um pouco depois da anterior, dentro do mesmo progresso de entrada.
  const fill = useAnimatedStyle(() => {
    const local = Math.min(1, Math.max(0, (reveal.value - index * 0.08) / 0.7));
    return { width: `${100 * share * local}%`, height: 8 + 4 * on.value };
  });
  const row = useAnimatedStyle(() => ({ opacity: 1 - 0.5 * recede.value }));
  return <Animated.View layout={reduced ? undefined : LinearTransition.duration(240)} style={row}>
    <SoftPressable accessibilityRole="button" accessibilityState={{ selected }}
      accessibilityLabel={`${label}, ${count} ${count === 1 ? "projeto" : "projetos"}, ${shareLabel(count, total)} do total`} onPress={onPress} style={styles.row}>
      <Text style={[ui.body, styles.name, selected && { color: workspace.text }]} numberOfLines={1}>{label}</Text>
      <View style={[styles.track, { backgroundColor: workspace.line }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Animated.View style={[styles.fill, { backgroundColor: color }, fill]} />
      </View>
      <AnimatedCount value={count} replay={replay} style={[styles.count, { color: workspace.text }]} />
    </SoftPressable>
    {selected && <Animated.Text entering={reduced ? undefined : FadeIn.duration(200)} exiting={reduced ? undefined : FadeOut.duration(120)} style={[ui.muted, styles.detail]}>
      {`${shareLabel(count, total)} dos projetos estão em "${label.toLowerCase()}"`}
    </Animated.Text>}
  </Animated.View>;
}

export function ProjectPipeline({ counts, total, replay = 0 }: { counts: Counts; total: number; replay?: number }) {
  const { colors, workspace, ui } = useAppTheme();
  const reveal = useReveal(replay, 200, 900);
  const [selected, setSelected] = useState<string | null>(null);
  if (!total) return <Text style={ui.body}>Nenhum projeto cadastrado.</Text>;

  const stages = [
    { label: "Pendentes", count: counts.PENDING, color: colors.warningInk },
    { label: "Em andamento", count: counts.IN_PROGRESS, color: colors.chartCreated },
    { label: "Em revisão", count: counts.IN_REVIEW, color: colors.assistantInk },
    { label: "Concluídos", count: counts.COMPLETED, color: colors.chartResolved },
  ];
  return <View style={styles.root}>
    <View style={styles.total}>
      <AnimatedCount value={total} replay={replay} style={[styles.totalNumber, { color: workspace.text }]} />
      <Text style={ui.muted}>{total === 1 ? "projeto no total" : "projetos no total"}</Text>
    </View>
    <View testID="dashboard-project-stages" style={styles.rows}>
      {stages.map((stage, index) => <Row key={stage.label} {...stage} total={total} index={index} reveal={reveal} replay={replay}
        selected={selected === stage.label} dimmed={selected !== null && selected !== stage.label}
        onPress={() => { haptics.tap(); setSelected((current) => (current === stage.label ? null : stage.label)); }} />)}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  root: { gap: 8 },
  total: { flexDirection: "row", alignItems: "baseline", gap: 8, marginBottom: 4 },
  totalNumber: { fontFamily: FONT_FAMILY.semibold, fontSize: 34, lineHeight: 40, letterSpacing: -0.8, fontVariant: ["tabular-nums"], minWidth: 40 },
  rows: { gap: 2 },
  row: { flexDirection: "row", alignItems: "center", minHeight: 48, gap: 12 },
  name: { flexBasis: "34%", flexShrink: 1 },
  track: { flex: 1, minWidth: 0, height: 12, borderRadius: 6, justifyContent: "center", overflow: "hidden" },
  fill: { borderRadius: 6 },
  count: { minWidth: 32, textAlign: "right", fontFamily: FONT_FAMILY.semibold, fontSize: 16, lineHeight: 22, fontVariant: ["tabular-nums"] },
  detail: { paddingBottom: 6 },
});
