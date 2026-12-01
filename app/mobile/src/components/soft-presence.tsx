/**
 * Presença suave: blocos que entram, saem e se reacomodam com fade, sem corte seco.
 * Cobre estados condicionais (carregando, erro, painéis que abrem) e trocas de conteúdo por chave.
 * Respeita movimento reduzido. Consumidores: estados de dados, esqueletos e telas autenticadas.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { cancelAnimation, Easing, FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withSequence, withTiming, type SharedValue } from "react-native-reanimated";
import { SOFT_MOTION, useWorkspaceReducedMotion } from "./workspace-motion";

const EASE = SOFT_MOTION.easing;

/** Entra com fade, sai com fade e acompanha a mudança de altura dos vizinhos. */
export function SoftPresence({ children, style, delay = 0, layout = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; delay?: number; layout?: boolean }) {
  const reduced = useWorkspaceReducedMotion();
  if (reduced) return <View style={style}>{children}</View>;
  return <Animated.View entering={FadeIn.duration(280).delay(delay).easing(EASE)} exiting={FadeOut.duration(170)}
    layout={layout ? LinearTransition.duration(260).easing(EASE) : undefined} style={style}>{children}</Animated.View>;
}

/**
 * Opacidade que apaga de leve e volta quando a chave muda (filtro, aba, seção). O conteúdo troca por
 * baixo da leve transparência e reaparece, em vez de pular de um estado para o outro.
 */
export function useSoftSwapValue(key: string | number | boolean, { dip = 0.3, duration = 300 }: { dip?: number; duration?: number } = {}) {
  const reduced = useWorkspaceReducedMotion();
  const opacity = useSharedValue(1);
  const previous = useRef(key);
  useEffect(() => {
    if (previous.current === key) return;
    previous.current = key;
    if (reduced) return;
    opacity.value = withSequence(withTiming(dip, { duration: 0 }), withTiming(1, { duration, easing: Easing.out(Easing.cubic) }));
  }, [key, reduced, dip, duration, opacity]);
  useEffect(() => () => cancelAnimation(opacity), [opacity]);
  return opacity;
}

/** Aplica a opacidade compartilhada a um trecho (por exemplo, cada linha de uma lista que se filtra). */
export function SwapLayer({ value, children, style, layout = false }: { value: SharedValue<number>; children: ReactNode; style?: StyleProp<ViewStyle>; layout?: boolean }) {
  const reduced = useWorkspaceReducedMotion();
  const animated = useAnimatedStyle(() => ({ opacity: value.value }));
  return <Animated.View layout={layout && !reduced ? LinearTransition.duration(260).easing(EASE) : undefined} style={[style, animated]}>{children}</Animated.View>;
}

export function SoftSwap({ swapKey, children, style, dip, layout }: { swapKey: string | number | boolean; children: ReactNode; style?: StyleProp<ViewStyle>; dip?: number; layout?: boolean }) {
  const value = useSoftSwapValue(swapKey, { dip });
  return <SwapLayer value={value} style={style} layout={layout}>{children}</SwapLayer>;
}
