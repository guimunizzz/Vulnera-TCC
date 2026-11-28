/**
 * Tela da chamada de voz: a Vuvu grande, o estado em texto e o botão de encerrar.
 * O áudio e a expressão são controlados pela página da Vuvu; consumida pelo assistente.
 */
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { voiceStatusLabel, type VoiceSession, type VuvuCallState, type VuvuPageMessage } from "../lib/vuvu-call";
import { FONT_FAMILY, RADIUS } from "../theme/tokens";
import { useAppTheme } from "../theme/use-app-theme";
import { AssistantMascot } from "./assistant-mascot";
import { SoftPressable } from "./workspace-motion";

interface Props {
  state: VuvuCallState;
  error: string | null;
  /** Última etapa da conexão; só em desenvolvimento, para saber onde a chamada parou. */
  step?: string | null;
  session: VoiceSession | null;
  onMessage(message: VuvuPageMessage): void;
  onEnd(): void;
  onRetry(): void;
}

export function VuvuCallView({ state, error, step, session, onMessage, onEnd, onRetry }: Props) {
  const { workspace, ui } = useAppTheme();
  const label = voiceStatusLabel(state);
  const minutes = session ? Math.max(1, Math.round(session.maxSeconds / 60)) : null;
  return <View style={styles.root} testID="vuvu-call">
    <View style={styles.stage}>
      <View style={[styles.halo, { backgroundColor: workspace.neutralTint, borderColor: workspace.line }]} />
      {/* A página controla expressão e boca; a atividade abaixo só vale até a chamada começar. */}
      <AssistantMascot width={230} activity="idle" voice={{ session, onMessage }} />
    </View>
    {error ? <Text accessibilityRole="alert" style={[ui.body, styles.center, { color: workspace.dangerInk }]}>{error}</Text>
      : <Text accessibilityLiveRegion="polite" style={[ui.heading, styles.center]}>{label}</Text>}
    {step ? <Text style={[ui.muted, styles.center, styles.privacy]}>etapa: {step}</Text> : null}
    <View style={styles.actions}>
      {error && <SoftPressable accessibilityRole="button" accessibilityLabel="Tentar ligar de novo" onPress={onRetry} style={[styles.button, { borderColor: workspace.actionBorder }]}>
        <Ionicons name="refresh" size={20} color={workspace.lavender} />
        <Text style={[ui.body, { color: workspace.lavender }]}>Tentar de novo</Text>
      </SoftPressable>}
      <SoftPressable accessibilityRole="button" accessibilityLabel={error ? "Voltar ao chat" : "Encerrar chamada"} onPress={onEnd}
        style={[styles.button, styles.end, { backgroundColor: `${workspace.dangerInk}22`, borderColor: `${workspace.dangerInk}66` }]}>
        <Ionicons name={error ? "chatbubble-ellipses-outline" : "call"} size={20} color={workspace.dangerInk} />
        <Text style={[ui.body, { color: workspace.dangerInk }]}>{error ? "Voltar ao chat" : "Encerrar"}</Text>
      </SoftPressable>
    </View>
    <Text style={[ui.muted, styles.center, styles.privacy]}>
      O áudio da chamada é enviado ao Google para gerar a resposta e não é guardado pelo Vulnera. Evite falar dados sensíveis.{minutes ? ` A chamada termina em até ${minutes} min.` : ""}
    </Text>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", gap: 20, padding: 24 },
  stage: { width: 250, height: 250, alignItems: "center", justifyContent: "center" },
  halo: { position: "absolute", width: 210, height: 210, borderRadius: 105, borderWidth: 1 },
  center: { textAlign: "center" },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 12 },
  button: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 18, borderRadius: RADIUS.control, borderWidth: 1 },
  end: { minWidth: 140, justifyContent: "center" },
  privacy: { fontSize: 12, fontFamily: FONT_FAMILY.regular, maxWidth: 320 },
});
