/**
 * Cortina da troca de tema: o app escurece até a cor de fundo, o tema muda por baixo e a cortina
 * se dissolve na cor nova, evitando o corte seco entre Roxo profundo e Claro.
 * Montada uma vez na raiz; Minha conta aciona a troca por `switchThemeSmoothly`.
 */
import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, { cancelAnimation, Easing, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useThemeStore, type ThemeMode } from "../store/theme.store";
import { themeBackground } from "../theme/use-app-theme";

const COVER_MS = 150;
const TINT_MS = 200;
const REVEAL_MS = 320;

let start: ((mode: ThemeMode) => void) | null = null;

/** Troca o tema com a cortina; sem a cortina montada (ou com movimento reduzido) troca direto. */
export function switchThemeSmoothly(mode: ThemeMode) {
  if (start) start(mode);
  else useThemeStore.getState().setMode(mode);
}

export function ThemeCurtain() {
  const reduced = useReducedMotion();
  const cover = useSharedValue(0);
  const tint = useSharedValue(0);
  const from = useSharedValue("#000000");
  const to = useSharedValue("#000000");

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let busy = false;
    start = (mode) => {
      const state = useThemeStore.getState();
      if (mode === state.mode) return;
      if (reduced || busy) { state.setMode(mode); return; }
      busy = true;
      from.value = themeBackground(state.mode);
      to.value = themeBackground(mode);
      tint.value = 0;
      cover.value = withTiming(1, { duration: COVER_MS, easing: Easing.out(Easing.quad) });
      timers.push(setTimeout(() => {
        useThemeStore.getState().setMode(mode);
        tint.value = withTiming(1, { duration: TINT_MS, easing: Easing.inOut(Easing.quad) });
      }, COVER_MS + 20));
      timers.push(setTimeout(() => {
        cover.value = withTiming(0, { duration: REVEAL_MS, easing: Easing.inOut(Easing.quad) });
      }, COVER_MS + 20 + TINT_MS + 40));
      timers.push(setTimeout(() => { busy = false; }, COVER_MS + 20 + TINT_MS + 40 + REVEAL_MS));
    };
    return () => { start = null; timers.forEach(clearTimeout); cancelAnimation(cover); cancelAnimation(tint); };
  }, [reduced, cover, tint, from, to]);

  const style = useAnimatedStyle(() => ({ opacity: cover.value, backgroundColor: interpolateColor(tint.value, [0, 1], [from.value, to.value]) }));
  return <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.curtain, style]} />;
}

const styles = StyleSheet.create({ curtain: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, elevation: 1000 } });
