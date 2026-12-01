/**
 * Número que corre suavemente até o valor novo (na entrada e a cada mudança), sem renderizar o React
 * a cada quadro. Na web e com movimento reduzido mostra o valor direto. Consumido pelos gráficos do Painel.
 */
import { useEffect, useRef } from "react";
import { Platform, StyleSheet, Text, TextInput, type StyleProp, type TextInputProps, type TextStyle } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import { useWorkspaceReducedMotion } from "../workspace-motion";

const AnimatedInput = Animated.createAnimatedComponent(TextInput);

function formatWhole(value: number, signed: boolean): string {
  "worklet";
  const rounded = Math.round(value);
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  if (rounded < 0) return `-${digits}`;
  return signed && rounded > 0 ? `+${digits}` : digits;
}

interface Props {
  value: number;
  style?: StyleProp<TextStyle>;
  /** Mostra "+" nos positivos (saldos). */
  signed?: boolean;
  /** Muda para recomeçar do zero (volta da aba ao foco). */
  replay?: number;
  duration?: number;
}

export function AnimatedCount({ value, style, signed = false, replay = 0, duration = 700 }: Props) {
  const reduced = useWorkspaceReducedMotion();
  const staticOnly = reduced || Platform.OS === "web";
  const shown = useSharedValue(staticOnly ? value : 0);
  const lastReplay = useRef(replay);
  useEffect(() => {
    if (staticOnly) { shown.value = value; return; }
    if (lastReplay.current !== replay) { lastReplay.current = replay; shown.value = 0; }
    shown.value = withTiming(value, { duration, easing: Easing.out(Easing.cubic) });
    return () => cancelAnimation(shown);
  }, [value, replay, duration, staticOnly, shown]);
  const animatedProps = useAnimatedProps(() => ({ text: formatWhole(shown.value, signed) }) as Partial<TextInputProps>);
  if (staticOnly) return <Text style={style}>{formatWhole(value, signed)}</Text>;
  return <AnimatedInput editable={false} pointerEvents="none" scrollEnabled={false} caretHidden underlineColorAndroid="transparent"
    importantForAccessibility="no" accessibilityElementsHidden allowFontScaling
    defaultValue={formatWhole(value, signed)} animatedProps={animatedProps} style={[styles.input, style]} />;
}

const styles = StyleSheet.create({ input: { padding: 0, margin: 0, borderWidth: 0 } });
