/**
 * Tela da chamada de voz com a Vuvu, no estilo de uma ligação: avatar grande com anéis que pulsam,
 * nome, estado ou cronômetro, e botões redondos de microfone e desligar.
 * O áudio e a expressão são controlados pela página da Vuvu; consumida pelo assistente.
 */
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { formatCallTime, isCallConnected, voiceStatusLabel, type VoiceSession, type VuvuCallState, type VuvuPageMessage } from "../lib/vuvu-call";
import { FONT_FAMILY } from "../theme/tokens";
import { useAppTheme } from "../theme/use-app-theme";
import { AssistantMascot } from "./assistant-mascot";
import { SoftPressable, useWorkspaceReducedMotion } from "./workspace-motion";

interface Props {
  state: VuvuCallState;
  error: string | null;
  /** Última etapa da conexão; só em desenvolvimento, para saber onde a chamada parou. */
  step?: string | null;
  session: VoiceSession | null;
  muted: boolean;
  elapsed: number;
  onMessage(message: VuvuPageMessage): void;
  onToggleMute(): void;
  onEnd(): void;
  onRetry(): void;
}

const STAGE = 300;
const AVATAR = 220;
const RINGS = [0, 1, 2];
/** Quanto mais viva a conversa, mais rápido o pulso: chamando e falando pulsam mais que ouvindo. */
const PULSE_MS: Partial<Record<VuvuCallState, number>> = { requesting: 1900, connecting: 1900, unlock: 2400, listening: 3200, thinking: 2200, speaking: 1300 };

function Ring({ progress, index, color }: { progress: { value: number }; index: number; color: string }) {
  const style = useAnimatedStyle(() => {
    const phase = (progress.value + index / RINGS.length) % 1;
    return { opacity: 0.38 * (1 - phase), transform: [{ scale: 0.62 + 0.38 * phase * 1.6 }] };
  });
  return <Animated.View pointerEvents="none" style={[styles.ring, { borderColor: color }, style]} />;
}

export function VuvuCallView({ state, error, step, session, muted, elapsed, onMessage, onToggleMute, onEnd, onRetry }: Props) {
  const { workspace, ui } = useAppTheme();
  const reduced = useWorkspaceReducedMotion();
  const connected = isCallConnected(state);
  const minutes = session ? Math.max(1, Math.round(session.maxSeconds / 60)) : null;
  const duration = PULSE_MS[state];
  const progress = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(progress);
    progress.value = 0;
    if (reduced || error || !duration) return;
    progress.value = withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(progress);
  }, [duration, error, progress, reduced]);

  const status = error ? null : state === "unlock" ? "Toque na Vuvu para ativar o áudio" : connected && muted ? "Microfone desligado" : voiceStatusLabel(state);
  return <View style={styles.root} testID="vuvu-call">
    <View style={styles.top}>
      <Text accessibilityRole="header" style={[ui.heading, styles.name, { color: workspace.text }]}>Vuvu</Text>
      <Text style={[ui.muted, styles.center]}>Assistente do Vulnera</Text>
      {error ? <Text accessibilityRole="alert" style={[ui.body, styles.center, styles.error, { color: workspace.dangerInk }]}>{error}</Text>
        : <Text accessibilityLiveRegion="polite" style={[ui.body, styles.center, styles.status, { color: workspace.lavender }]}>
          {connected ? `${formatCallTime(elapsed)} · ${status}` : status}
        </Text>}
      {step ? <Text style={[ui.muted, styles.center, styles.small]}>etapa: {step}</Text> : null}
    </View>

    <View style={styles.stage}>
      <Svg width={STAGE} height={STAGE} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="vuvuGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={workspace.lavender} stopOpacity={0.34} />
            <Stop offset="0.6" stopColor={workspace.lavender} stopOpacity={0.1} />
            <Stop offset="1" stopColor={workspace.lavender} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={STAGE / 2} cy={STAGE / 2} r={STAGE / 2} fill="url(#vuvuGlow)" />
      </Svg>
      {RINGS.map((index) => <Ring key={index} index={index} progress={progress} color={workspace.lavender} />)}
      <View style={[styles.avatar, { backgroundColor: workspace.neutralTint, borderColor: workspace.line }]}>
        {/* A página controla expressão e boca; a atividade abaixo só vale até a chamada começar. */}
        <AssistantMascot width={AVATAR - 20} activity="idle" voice={{ session, onMessage, muted }} />
      </View>
    </View>

    <View style={styles.bottom}>
      <View style={styles.actions}>
        {error ? <View style={styles.control}>
          <SoftPressable accessibilityRole="button" accessibilityLabel="Tentar ligar de novo" onPress={onRetry}
            style={[styles.round, { backgroundColor: workspace.actionBg, borderColor: workspace.actionBorder }]}>
            <Ionicons name="call" size={28} color={workspace.lavender} />
          </SoftPressable>
          <Text style={[ui.muted, styles.label]}>Ligar de novo</Text>
        </View> : <View style={styles.control}>
          <SoftPressable accessibilityRole="button" accessibilityLabel={muted ? "Ativar microfone" : "Silenciar microfone"} accessibilityState={{ selected: muted, disabled: !connected }}
            disabled={!connected} onPress={onToggleMute}
            style={[styles.round, { backgroundColor: muted ? workspace.text : workspace.neutralTint, borderColor: workspace.line, opacity: connected ? 1 : 0.45 }]}>
            <Ionicons name={muted ? "mic-off" : "mic"} size={28} color={muted ? workspace.background : workspace.text} />
          </SoftPressable>
          <Text style={[ui.muted, styles.label]}>{muted ? "Ativar" : "Silenciar"}</Text>
        </View>}
        <View style={styles.control}>
          <SoftPressable accessibilityRole="button" accessibilityLabel={error ? "Voltar ao chat" : "Encerrar chamada"} onPress={onEnd}
            style={[styles.round, styles.end, { backgroundColor: workspace.dangerActionBg, borderColor: workspace.dangerActionBorder }]}>
            <Ionicons name={error ? "chatbubble-ellipses" : "call"} size={30} color={workspace.dangerInk} style={error ? undefined : styles.hangup} />
          </SoftPressable>
          <Text style={[ui.muted, styles.label]}>{error ? "Voltar ao chat" : "Desligar"}</Text>
        </View>
      </View>
      <Text style={[ui.muted, styles.center, styles.small]}>
        O áudio da chamada é enviado ao Google para gerar a resposta e não é guardado pelo Vulnera. A Vuvu só fala da plataforma e não vê dados da sua conta.{minutes ? ` A chamada termina em até ${minutes} min.` : ""}
      </Text>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "space-between", paddingVertical: 24, paddingHorizontal: 24 },
  top: { alignItems: "center", gap: 4, minHeight: 96 },
  name: { fontSize: 28, lineHeight: 34 },
  status: { fontFamily: FONT_FAMILY.medium },
  error: { maxWidth: 320 },
  center: { textAlign: "center" },
  stage: { width: STAGE, height: STAGE, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", width: STAGE - 20, height: STAGE - 20, borderRadius: (STAGE - 20) / 2, borderWidth: 2 },
  avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, borderWidth: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  bottom: { alignItems: "center", gap: 20, width: "100%" },
  actions: { flexDirection: "row", justifyContent: "center", gap: 44 },
  control: { alignItems: "center", gap: 8 },
  round: { width: 68, height: 68, borderRadius: 34, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  end: { width: 76, height: 76, borderRadius: 38 },
  hangup: { transform: [{ rotate: "135deg" }] },
  label: { fontSize: 12 },
  small: { fontSize: 12, fontFamily: FONT_FAMILY.regular, maxWidth: 320 },
});
