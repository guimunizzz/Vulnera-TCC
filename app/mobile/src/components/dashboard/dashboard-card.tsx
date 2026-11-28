/**
 * Cartão do Painel: entra com um leve avanço e fade escalonados, e troca o esqueleto pelo conteúdo por
 * cross-fade, sem corte. Consumido pela tela do Painel para cada gráfico.
 */
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { cancelAnimation, Easing, FadeIn, LinearTransition, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import { useAppTheme } from "../../theme/use-app-theme";
import { SOFT_MOTION, useWorkspaceReducedMotion } from "../workspace-motion";

export function DashboardCard({ title, subtitle, delay = 0, children }: { title: string; subtitle?: string; delay?: number; children: ReactNode }) {
  const { workspace, ui } = useAppTheme();
  const reduced = useWorkspaceReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    progress.value = reduced ? 1 : withDelay(delay, withTiming(1, { ...SOFT_MOTION, duration: 420 }));
    return () => cancelAnimation(progress);
  }, [delay, progress, reduced]);
  const motion = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ translateY: (1 - progress.value) * 12 }, { scale: 0.985 + 0.015 * progress.value }] }));
  return <Animated.View layout={reduced ? undefined : LinearTransition.duration(300)} style={[styles.card, { backgroundColor: workspace.surface, borderColor: workspace.line }, motion]}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={ui.heading}>{title}</Text>
      {subtitle ? <Text style={ui.muted}>{subtitle}</Text> : null}
    </View>
    {children}
  </Animated.View>;
}

/**
 * Troca o esqueleto pelo conteúdo com cross-fade: o esqueleto fica por cima, esmaece e só então sai,
 * enquanto o gráfico aparece por baixo. O cartão mantém a altura, então nada pula.
 */
export function LoadSwap({ ready, height, label, children }: { ready: boolean; height: number; label: string; children: ReactNode }) {
  const reduced = useWorkspaceReducedMotion();
  const [placeholder, setPlaceholder] = useState(!ready);
  const fade = useSharedValue(ready ? 0 : 1);
  useEffect(() => {
    if (!ready) { setPlaceholder(true); fade.value = 1; return; }
    fade.value = withTiming(0, { duration: reduced ? 0 : 280, easing: Easing.out(Easing.quad) });
    const timer = setTimeout(() => setPlaceholder(false), reduced ? 0 : 320);
    return () => clearTimeout(timer);
  }, [ready, reduced, fade]);
  const overlay = useAnimatedStyle(() => ({ opacity: fade.value }));
  return <View style={placeholder ? { minHeight: height } : undefined}>
    {ready && <Animated.View entering={reduced ? undefined : FadeIn.duration(380)} style={styles.content}>{children}</Animated.View>}
    {placeholder && <Animated.View pointerEvents="none" style={[styles.overlay, overlay]}><ChartPlaceholder height={height} label={label} /></Animated.View>}
  </View>;
}

/** Bloco neutro no formato do gráfico enquanto a API responde; pulso lento e discreto. */
function ChartPlaceholder({ height, label }: { height: number; label: string }) {
  const { workspace } = useAppTheme();
  const reduced = useWorkspaceReducedMotion();
  const phase = useSharedValue(0);
  useEffect(() => {
    if (!reduced) phase.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => cancelAnimation(phase);
  }, [reduced, phase]);
  const pulse = useAnimatedStyle(() => ({ opacity: reduced ? 1 : 0.55 + 0.45 * phase.value }));
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityState={{ busy: true }} aria-busy>
    <Animated.View style={[styles.placeholder, { height, backgroundColor: workspace.neutralTint }, pulse]} />
  </View>;
}

const styles = StyleSheet.create({
  card: { padding: 18, borderRadius: 22, borderWidth: 1, gap: 18 },
  heading: { gap: 3 },
  content: { gap: 16 },
  placeholder: { borderRadius: 16 },
  overlay: { position: "absolute", top: 0, left: 0, right: 0 },
});
