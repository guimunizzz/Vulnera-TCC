/**
 * Rosca dos achados em aberto por severidade. Os arcos entram girando, o toque numa fatia ou na legenda
 * destaca a severidade (as outras recuam) e o centro troca por fade entre o total e o valor escolhido.
 * Consumida pela tela do Painel.
 */
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { interpolateColor, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, G } from "react-native-svg";
import { donutArcs, shareLabel } from "../../lib/chart-geometry";
import { graphSeverities, type exposureOverview } from "../../lib/dashboard";
import { haptics } from "../../lib/haptics";
import { FONT_FAMILY } from "../../theme/tokens";
import { useAppTheme } from "../../theme/use-app-theme";
import { SoftPressable } from "../workspace-motion";
import { AnimatedCount } from "./animated-count";
import { SELECT_MOTION, useReveal } from "./use-reveal";

type Severity = (typeof graphSeverities)[number];
type Overview = ReturnType<typeof exposureOverview>;

const labels: Record<Severity, string> = { CRITICAL: "Críticos", HIGH: "Altos", MEDIUM: "Médios", LOW: "Baixos" };
const singular: Record<Severity, string> = { CRITICAL: "crítico", HIGH: "alto", MEDIUM: "médio", LOW: "baixo" };
const SIZE = 200;
const STROKE = 16;
const GROW = 6;
const CENTER = SIZE / 2;
const RADIUS = (SIZE - STROKE - GROW - 4) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 4;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const number = new Intl.NumberFormat("pt-BR");

interface SegmentProps { start: number; length: number; color: string; reveal: SharedValue<number>; selected: boolean; dimmed: boolean }

function Segment({ start, length, color, reveal, selected, dimmed }: SegmentProps) {
  const emphasis = useSharedValue(0);
  const recede = useSharedValue(0);
  useEffect(() => {
    emphasis.value = withTiming(selected ? 1 : 0, SELECT_MOTION);
    recede.value = withTiming(dimmed ? 1 : 0, SELECT_MOTION);
  }, [selected, dimmed, emphasis, recede]);
  const animatedProps = useAnimatedProps(() => {
    // O traço cresce do começo do anel até o fim; cada fatia aparece quando a varredura chega nela.
    const visible = Math.max(0, Math.min(length, reveal.value * CIRCUMFERENCE - start));
    return { strokeDasharray: `${visible} ${CIRCUMFERENCE}`, strokeWidth: STROKE + GROW * emphasis.value, opacity: 1 - 0.65 * recede.value };
  });
  if (length <= 0) return null;
  return <AnimatedCircle cx={CENTER} cy={CENTER} r={RADIUS} fill="none" stroke={color} strokeDashoffset={-start} animatedProps={animatedProps} />;
}

function LegendChip({ severity, count, total, color, selected, dimmed, onPress }: {
  severity: Severity; count: number; total: number; color: string; selected: boolean; dimmed: boolean; onPress: () => void;
}) {
  const { workspace, ui } = useAppTheme();
  const on = useSharedValue(0);
  const recede = useSharedValue(0);
  useEffect(() => {
    on.value = withTiming(selected ? 1 : 0, SELECT_MOTION);
    recede.value = withTiming(dimmed ? 1 : 0, SELECT_MOTION);
  }, [selected, dimmed, on, recede]);
  const style = useAnimatedStyle(() => ({
    borderColor: interpolateColor(on.value, [0, 1], [workspace.line, color]),
    backgroundColor: interpolateColor(on.value, [0, 1], [workspace.raised, `${color}24`]),
    opacity: 1 - 0.45 * recede.value,
  }));
  return <Animated.View style={[styles.chip, style]}>
    <SoftPressable accessibilityRole="button" accessibilityState={{ selected }}
      accessibilityLabel={`${labels[severity]}, ${number.format(count)}, ${shareLabel(count, total)} dos achados em aberto`}
      onPress={onPress} style={styles.chipPress}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <View style={ui.grow}>
        <Text style={[ui.muted, styles.chipLabel]} numberOfLines={1}>{labels[severity]}</Text>
        <Text style={[styles.chipCount, { color: workspace.text }]}>{number.format(count)}<Text style={[ui.muted, styles.chipShare]}>{`  ${shareLabel(count, total)}`}</Text></Text>
      </View>
    </SoftPressable>
  </Animated.View>;
}

export function ExposureDonut({ data, replay = 0 }: { data: Overview; replay?: number }) {
  const { colors, workspace, ui } = useAppTheme();
  const reveal = useReveal(replay, 0, 1000);
  const [selected, setSelected] = useState<Severity | null>(null);
  // O centro guarda a última escolha para o texto sair em fade em vez de sumir de repente.
  const [shown, setShown] = useState<Severity>("CRITICAL");
  const focus = useSharedValue(0);
  useEffect(() => { focus.value = withTiming(selected ? 1 : 0, SELECT_MOTION); }, [selected, focus]);
  const totalLayer = useAnimatedStyle(() => ({ opacity: 1 - focus.value, transform: [{ scale: 1 - 0.04 * focus.value }] }));
  const pickedLayer = useAnimatedStyle(() => ({ opacity: focus.value, transform: [{ scale: 0.96 + 0.04 * focus.value }] }));

  const severityColors: Record<Severity, string> = { CRITICAL: colors.severity.critical, HIGH: colors.severity.high, MEDIUM: colors.severity.medium, LOW: colors.severity.low };
  const values = graphSeverities.map((severity) => data.bySeverity[severity]);
  const arcs = donutArcs(values, CIRCUMFERENCE, GAP);
  const choose = (severity: Severity) => {
    if (data.bySeverity[severity] === 0) return;
    haptics.tap();
    setSelected((current) => (current === severity ? null : severity));
    setShown(severity);
  };

  const empty = data.total === 0;
  return <View style={styles.root}>
    <View style={styles.donut} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={SIZE} height={SIZE}>
        <Circle cx={CENTER} cy={CENTER} r={RADIUS} fill="none" stroke={workspace.line} strokeWidth={STROKE} opacity={empty ? 1 : 0.45} />
        <G rotation={-90} origin={`${CENTER}, ${CENTER}`}>
          {graphSeverities.map((severity, index) => <Segment key={severity} start={arcs[index].start} length={arcs[index].length}
            color={severityColors[severity]} reveal={reveal} selected={selected === severity} dimmed={selected !== null && selected !== severity} />)}
        </G>
      </Svg>
      <View style={styles.center} pointerEvents="none">
        <Animated.View style={[styles.layer, totalLayer]}>
          <AnimatedCount value={data.total} replay={replay} style={[styles.total, { color: workspace.text }]} />
          <Text style={ui.muted}>{empty ? "tudo em dia" : data.total === 1 ? "achado em aberto" : "achados em aberto"}</Text>
        </Animated.View>
        <Animated.View style={[styles.layer, pickedLayer]}>
          <Text style={[styles.total, { color: severityColors[shown] }]}>{number.format(data.bySeverity[shown])}</Text>
          <Text style={ui.muted}>{`${singular[shown]}${data.bySeverity[shown] === 1 ? "" : "s"} · ${shareLabel(data.bySeverity[shown], data.total)}`}</Text>
        </Animated.View>
      </View>
    </View>
    <View style={styles.legend}>
      {graphSeverities.map((severity) => <LegendChip key={severity} severity={severity} count={data.bySeverity[severity]} total={data.total}
        color={severityColors[severity]} selected={selected === severity} dimmed={selected !== null && selected !== severity} onPress={() => choose(severity)} />)}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  root: { gap: 18, alignItems: "center" },
  donut: { width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" },
  center: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  layer: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center", gap: 2 },
  total: { fontFamily: FONT_FAMILY.semibold, fontSize: 44, lineHeight: 50, letterSpacing: -1.2, fontVariant: ["tabular-nums"], textAlign: "center", minWidth: 120 },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: 10, width: "100%" },
  chip: { flexGrow: 1, flexBasis: "46%", borderWidth: 1, borderRadius: 16, overflow: "hidden" },
  chipPress: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingHorizontal: 12, minHeight: 56 },
  swatch: { width: 10, height: 10, borderRadius: 5 },
  chipLabel: { fontSize: 12, lineHeight: 16 },
  chipCount: { fontFamily: FONT_FAMILY.semibold, fontSize: 18, lineHeight: 24, fontVariant: ["tabular-nums"] },
  chipShare: { fontSize: 12, fontFamily: FONT_FAMILY.regular },
});
