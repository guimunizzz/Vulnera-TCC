/**
 * Progresso 0→1 compartilhado pelas animações de entrada dos gráficos do Painel.
 * Reinicia quando a aba volta ao foco (`replay`); com movimento reduzido já nasce completo.
 */
import { useEffect } from "react";
import { cancelAnimation, Easing, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useWorkspaceReducedMotion } from "../workspace-motion";

/** Curva suave de saída: começa rápido e pousa devagar, sem parada seca. */
export const SWEEP_EASING = Easing.out(Easing.cubic);
/** Seleção e destaque: curta e firme, com o mesmo pouso suave dos demais movimentos do app. */
export const SELECT_MOTION = { duration: 260, easing: Easing.bezier(0.22, 1, 0.36, 1) };

export function useReveal(replay = 0, delay = 0, duration = 900) {
  const reduced = useWorkspaceReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) { progress.value = 1; return; }
    progress.value = 0;
    progress.value = withDelay(delay, withTiming(1, { duration, easing: SWEEP_EASING }));
    return () => cancelAnimation(progress);
  }, [replay, delay, duration, reduced, progress]);
  return progress;
}
