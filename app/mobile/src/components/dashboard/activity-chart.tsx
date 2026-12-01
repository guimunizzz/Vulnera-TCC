/**
 * Novos × resolvidos por semana: curvas suaves com área em degradê que se desenham da esquerda para a
 * direita. Tocar ou arrastar escolhe a semana: a guia desliza, o ponto cresce e os números correm até
 * os valores dela. Consumido pela tela do Painel.
 */
import { useEffect, useId, useState } from "react";
import { StyleSheet, Text, View, type GestureResponderEvent } from "react-native";
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import Svg, { Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";
import { areaPath, axisTicks, columnCenter, nearestIndex, smoothPath } from "../../lib/chart-geometry";
import type { weeklyActivity } from "../../lib/exposure-trend";
import { haptics } from "../../lib/haptics";
import { FONT_FAMILY } from "../../theme/tokens";
import { useAppTheme } from "../../theme/use-app-theme";
import { AnimatedCount } from "./animated-count";
import { SELECT_MOTION, useReveal } from "./use-reveal";

type Activity = NonNullable<ReturnType<typeof weeklyActivity>>;

const HEIGHT = 148;
const TOP = 16;
const BOTTOM = 8;
const AXIS_WIDTH = 30;
const DOT = 10;
const HALO = 24;
const shortDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const whole = new Intl.NumberFormat("pt-BR");

function Dot({ x, y, color, hollow, selected, reveal, plotWidth, fill }: {
  x: number; y: number; color: string; hollow: boolean; selected: boolean; reveal: SharedValue<number>; plotWidth: number; fill: string;
}) {
  const on = useSharedValue(0);
  useEffect(() => { on.value = withTiming(selected ? 1 : 0, SELECT_MOTION); }, [selected, on]);
  // O ponto aparece quando o traço passa por ele.
  const point = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, (reveal.value * plotWidth - x) / 28)),
    transform: [{ scale: 1 + 0.5 * on.value }],
  }));
  const halo = useAnimatedStyle(() => ({ opacity: 0.28 * on.value * Math.min(1, Math.max(0, (reveal.value * plotWidth - x) / 28)), transform: [{ scale: 0.5 + 0.5 * on.value }] }));
  return <>
    <Animated.View pointerEvents="none" style={[styles.halo, { left: x - HALO / 2, top: y - HALO / 2, backgroundColor: color }, halo]} />
    <Animated.View pointerEvents="none" style={[styles.dot, { left: x - DOT / 2, top: y - DOT / 2, borderColor: color, backgroundColor: hollow ? fill : color }, point]} />
  </>;
}

function WeekLabel({ label, selected }: { label: string; selected: boolean }) {
  const { workspace } = useAppTheme();
  const on = useSharedValue(selected ? 1 : 0);
  useEffect(() => { on.value = withTiming(selected ? 1 : 0, SELECT_MOTION); }, [selected, on]);
  const style = useAnimatedStyle(() => ({ opacity: 0.55 + 0.45 * on.value }));
  return <Animated.Text style={[styles.week, { color: workspace.text }, style]}>{label}</Animated.Text>;
}

export function ActivityChart({ activity, replay = 0 }: { activity: Activity; replay?: number }) {
  const { colors, workspace, ui } = useAppTheme();
  const gradientId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const reveal = useReveal(replay, 120, 1100);
  const count = activity.weeks.length;
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState(count - 1);
  const index = Math.min(picked, count - 1);
  const week = activity.weeks[index];
  const balance = week.resolvidos - week.criados;
  const { ticks, scale } = axisTicks(activity.max);
  const y = (value: number) => TOP + (1 - value / scale) * (HEIGHT - TOP - BOTTOM);
  const baseline = y(0);

  const series = [
    { key: "criados", label: "Novos", color: colors.chartCreated, hollow: false, fill: 0.34 },
    { key: "resolvidos", label: "Resolvidos", color: colors.chartResolved, hollow: true, fill: 0.2 },
  ] as const;
  const lines = series.map((item) => {
    const points = activity.weeks.map((entry, position) => ({ x: columnCenter(position, width, count), y: y(entry[item.key]) }));
    return { ...item, points, line: smoothPath(points), area: areaPath(points, baseline) };
  });

  const guideX = useSharedValue(0);
  useEffect(() => { if (width > 0) guideX.value = withTiming(columnCenter(index, width, count), SELECT_MOTION); }, [index, width, count, guideX]);
  const guide = useAnimatedStyle(() => ({ opacity: reveal.value, transform: [{ translateX: guideX.value - 0.75 }] }));
  const clip = useAnimatedStyle(() => ({ width: width * reveal.value }));

  const select = (next: number) => {
    if (next === index) return;
    haptics.tap();
    setPicked(next);
  };
  const touch = (event: GestureResponderEvent) => select(nearestIndex(event.nativeEvent.locationX, width, count));
  const balanceColor = balance > 0 ? colors.chartResolved : balance < 0 ? colors.warningInk : workspace.muted;
  const summary = `Semana de ${shortDate(week.periodo)}: ${week.criados} novos, ${week.resolvidos} resolvidos`;

  return <View style={styles.root}>
    <Text style={ui.muted}>
      <Text style={[styles.strong, { color: workspace.text }]}>{whole.format(activity.created)}</Text>{" novos · "}
      <Text style={[styles.strong, { color: workspace.text }]}>{whole.format(activity.resolved)}</Text>{" resolvidos no período"}
    </Text>

    <View testID="dashboard-weekly-trend" accessible accessibilityRole="adjustable" accessibilityLabel="Novos e resolvidos por semana"
      accessibilityValue={{ text: summary }} accessibilityHint="Deslize para cima ou para baixo para trocar de semana"
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(event) => select(Math.min(count - 1, Math.max(0, index + (event.nativeEvent.actionName === "increment" ? 1 : -1))))}>
      <View style={styles.chartRow}>
        <View style={styles.axis}>
          {ticks.map((tick) => <Text key={tick} maxFontSizeMultiplier={1.2} style={[styles.tick, { color: workspace.muted, top: y(tick) - 8 }]}>{whole.format(tick)}</Text>)}
        </View>
        <View style={styles.plot} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          {width > 0 && <>
            <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill}>
              {ticks.map((tick) => <Line key={tick} x1={0} x2={width} y1={y(tick)} y2={y(tick)} stroke={workspace.line} strokeWidth={1} strokeDasharray={tick === 0 ? undefined : "2 5"} />)}
            </Svg>
            <Animated.View pointerEvents="none" style={[styles.clip, clip]}>
              <Svg width={width} height={HEIGHT}>
                <Defs>
                  {lines.map((item) => <LinearGradient key={item.key} id={`${gradientId}-${item.key}`} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={item.color} stopOpacity={item.fill} /><Stop offset="1" stopColor={item.color} stopOpacity={0} />
                  </LinearGradient>)}
                </Defs>
                {lines.map((item) => <Path key={`${item.key}-area`} d={item.area} fill={`url(#${gradientId}-${item.key})`} />)}
                {lines.map((item) => <Path key={`${item.key}-line`} d={item.line} fill="none" stroke={item.color} strokeWidth={2.5}
                  strokeLinecap="round" strokeLinejoin="round" strokeDasharray={item.hollow ? "7 5" : undefined} />)}
              </Svg>
            </Animated.View>
            <Animated.View pointerEvents="none" style={[styles.guide, { backgroundColor: workspace.muted }, guide]} />
            {lines.map((item) => item.points.map((point, position) => <Dot key={`${item.key}-${activity.weeks[position].periodo}`} x={point.x} y={point.y}
              color={item.color} hollow={item.hollow} fill={workspace.surface} selected={position === index} reveal={reveal} plotWidth={width} />))}
            <View style={StyleSheet.absoluteFill} onTouchStart={touch} onTouchMove={touch} />
          </>}
        </View>
      </View>
      <View style={styles.weeks}>
        <View style={{ width: AXIS_WIDTH }} />
        <View style={styles.weekRow}>
          {activity.weeks.map((entry, position) => <View key={entry.periodo} style={styles.weekCell}><WeekLabel label={shortDate(entry.periodo)} selected={position === index} /></View>)}
        </View>
      </View>
    </View>

    <View style={[styles.readout, { backgroundColor: workspace.raised, borderColor: workspace.line }]}>
      <Animated.Text key={week.periodo} entering={FadeIn.duration(200)} style={[ui.eyebrow, styles.readoutTitle]}>{`SEMANA DE ${shortDate(week.periodo)}`}</Animated.Text>
      <View style={styles.readoutRow}>
        <View style={styles.cell}>
          <View style={styles.cellLabel}><View style={[styles.marker, { backgroundColor: colors.chartCreated, borderColor: colors.chartCreated }]} /><Text style={ui.muted}>Novos</Text></View>
          <AnimatedCount value={week.criados} duration={450} style={[styles.value, { color: workspace.text }]} />
        </View>
        <View style={styles.cell}>
          <View style={styles.cellLabel}><View style={[styles.marker, { borderColor: colors.chartResolved }]} /><Text style={ui.muted}>Resolvidos</Text></View>
          <AnimatedCount value={week.resolvidos} duration={450} style={[styles.value, { color: workspace.text }]} />
        </View>
        <View style={styles.cell}>
          <Text style={ui.muted}>Saldo</Text>
          <AnimatedCount value={balance} signed duration={450} style={[styles.value, { color: balanceColor }]} />
        </View>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  root: { gap: 14 },
  strong: { fontFamily: FONT_FAMILY.semibold, fontVariant: ["tabular-nums"] },
  chartRow: { flexDirection: "row" },
  axis: { width: AXIS_WIDTH, height: HEIGHT },
  tick: { position: "absolute", left: 0, width: AXIS_WIDTH - 6, textAlign: "right", fontSize: 11, lineHeight: 16, fontVariant: ["tabular-nums"] },
  plot: { flex: 1, minWidth: 0, height: HEIGHT },
  clip: { position: "absolute", top: 0, left: 0, height: HEIGHT, overflow: "hidden" },
  guide: { position: "absolute", top: 6, bottom: BOTTOM, left: 0, width: 1.5, borderRadius: 1, opacity: 0.35 },
  dot: { position: "absolute", width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 2 },
  halo: { position: "absolute", width: HALO, height: HALO, borderRadius: HALO / 2 },
  weeks: { flexDirection: "row", marginTop: 6 },
  weekRow: { flex: 1, flexDirection: "row" },
  weekCell: { flex: 1, alignItems: "center" },
  week: { fontFamily: FONT_FAMILY.mono, fontSize: 11, lineHeight: 16 },
  readout: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  readoutTitle: { letterSpacing: 0.8 },
  readoutRow: { flexDirection: "row", gap: 8 },
  cell: { flex: 1, gap: 2 },
  cellLabel: { flexDirection: "row", alignItems: "center", gap: 6 },
  marker: { width: 8, height: 8, borderRadius: 4, borderWidth: 1.5 },
  value: { fontFamily: FONT_FAMILY.semibold, fontSize: 26, lineHeight: 32, letterSpacing: -0.5, fontVariant: ["tabular-nums"], minWidth: 56 },
});
