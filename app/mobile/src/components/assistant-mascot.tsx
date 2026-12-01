/**
 * Exibe a Vuvu animada em camadas, a mesma da web, dentro de um WebView sem navegação.
 * O chat mobile usa o retrato no cabeçalho e a apresentação na abertura da conversa.
 */
import { createElement, useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type RefAttributes } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { WebView, type WebViewMessageEvent, type WebViewProps } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/use-app-theme";
import { useWorkspaceReducedMotion } from "./workspace-motion";
import { parseVuvuMessage, type VoiceSession, type VuvuPageMessage } from "../lib/vuvu-call";
import { VUVU_WEBVIEW_HTML, type VuvuWebviewActivity } from "./vuvu-webview-html";

// A declaração da biblioteca usa `WebView<P = undefined>` e props `WebViewProps & P`, que viram `never`
// no TypeScript estrito. O alias só corrige o tipo; o componente é o mesmo.
type WebViewHandle = Pick<WebView<object>, "injectJavaScript">;
const NativeWebView = WebView as unknown as ComponentType<WebViewProps & RefAttributes<WebViewHandle>>;

// Mesma proporção do retrato anterior, para não mudar o layout do chat.
const CELL_ASPECT = 208 / 192;
// Microfone e áudio só funcionam em página de contexto seguro (https); só a Vuvu da chamada usa esse endereço.
const VOICE_ORIGIN = "https://vuvu.vulnera.local";
const VOICE_BASE_URL = `${VOICE_ORIGIN}/`;

export interface VuvuVoiceBridge {
  /** Sessão entregue pela API; ao ficar nula a chamada é encerrada. */
  session: VoiceSession | null;
  onMessage(message: VuvuPageMessage): void;
  /** Microfone silenciado: a chamada continua, mas o áudio da pessoa não é enviado. */
  muted?: boolean;
  /** Desligando: a página toca os bipes e fecha o áudio, enquanto a tela ainda está aberta. */
  hangup?: boolean;
}

interface Props {
  width: number;
  activity?: VuvuWebviewActivity;
  /** Muda para tocar de novo a mesma reação (por exemplo, uma nova resposta). */
  reactionKey?: string | number;
  /** Quando presente, esta Vuvu faz a chamada de voz (a página controla expressão e boca sozinha). */
  voice?: VuvuVoiceBridge;
}

export function AssistantMascot({ width, activity = "idle", reactionKey, voice }: Props) {
  const { colors } = useAppTheme();
  const reduced = useWorkspaceReducedMotion();
  const [failed, setFailed] = useState(false);
  const [pageReady, setPageReady] = useState(false);
  const native = useRef<WebViewHandle>(null);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const height = width * CELL_ASPECT;
  // O estado inicial entra antes do script da página; mudanças seguintes chegam por injeção.
  const initial = useRef({ activity, paused: reduced }).current;
  const html = useMemo(() => VUVU_WEBVIEW_HTML.replace("<script>", `<script>window.__VUVU_INITIAL__=${JSON.stringify(initial)};</script><script>`), [initial]);

  const latest = useRef({ activity, reduced });
  latest.current = { activity, reduced };
  // Mensagens enviadas antes de o iframe carregar se perdem; ao carregar, ele recebe o estado atual.
  const postToFrame = useCallback(() => frame.current?.contentWindow?.postMessage(JSON.stringify({ source: "vuvu-host", activity: latest.current.activity, paused: latest.current.reduced }), "*"), []);

  useEffect(() => {
    const call = `window.vuvu&&(window.vuvu.setPaused(${reduced}),window.vuvu.setActivity(${JSON.stringify(activity)}));true;`;
    if (Platform.OS === "web") postToFrame();
    else native.current?.injectJavaScript(call);
  }, [activity, reduced, reactionKey, postToFrame]);

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const listen = (event: MessageEvent) => {
      if (event.source === frame.current?.contentWindow && typeof event.data === "string" && event.data.includes("\"fail\"")) setFailed(true);
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, []);

  // A chamada só começa com a página pronta; ao soltar a sessão (ou sair da tela) ela é encerrada.
  const session = voice?.session ?? null;
  // Ref para o efeito não reiniciar a chamada quando o app recria o objeto `voice` a cada render.
  const voiceMessage = useRef(voice?.onMessage);
  voiceMessage.current = voice?.onMessage;
  useEffect(() => {
    const view = native.current;
    if (!pageReady || Platform.OS === "web" || !view) return;
    if (session) {
      if (__DEV__) console.log("[vuvu-voz] app: enviando a sessão à página");
      voiceMessage.current?.({ type: "voice-step", step: "app-injetou" });
    }
    if (session) view.injectJavaScript(`window.vuvu&&window.vuvu.startVoice(${JSON.stringify(session)},{bargeIn:true,greet:true});true;`);
    return () => view.injectJavaScript("window.vuvu&&window.vuvu.stopVoice();true;");
  }, [pageReady, session]);

  const hangup = voice?.hangup ?? false;
  useEffect(() => {
    if (!hangup || !pageReady || Platform.OS === "web") return;
    native.current?.injectJavaScript("window.vuvu&&window.vuvu.stopVoice();true;");
  }, [hangup, pageReady]);

  const muted = voice?.muted ?? false;
  useEffect(() => {
    if (!pageReady || Platform.OS === "web" || !session) return;
    native.current?.injectJavaScript(`window.vuvu&&window.vuvu.setMuted&&window.vuvu.setMuted(${muted});true;`);
  }, [pageReady, session, muted]);

  function onMessage(event: WebViewMessageEvent) {
    const message = parseVuvuMessage(event.nativeEvent.data);
    if (!message) return;
    if (message.type === "fail") setFailed(true);
    else if (message.type === "ready") setPageReady(true);
    voice?.onMessage(message);
  }

  return <View
    // Na chamada, um toque na Vuvu pode ser o gesto que o iOS exige para liberar o áudio.
    pointerEvents={voice ? "auto" : "none"}
    accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants"
    style={[styles.outer, { width, height }]}
  >
    {failed ? <Ionicons name="sparkles-outline" size={width * 0.5} color={colors.assistantInk} /> :
      Platform.OS === "web" ? createElement("iframe", {
        ref: frame, srcDoc: html, title: "Vuvu", onLoad: postToFrame, tabIndex: -1, "aria-hidden": true, sandbox: "allow-scripts",
        style: { width, height, border: 0, background: "transparent", pointerEvents: "none" },
      }) :
        <NativeWebView
          ref={native}
          testID={activity === "greeting" ? "vuvu-greeting" : undefined}
          source={voice ? { html, baseUrl: VOICE_BASE_URL } : { html }}
          // Fora da lista, a biblioteca abriria o endereço no navegador do aparelho antes da nossa regra. Na chamada
          // a lista é aberta e a regra abaixo bloqueia tudo que não seja a própria página.
          originWhitelist={voice ? ["*"] : ["about:*"]}
          // A página é local e estática: qualquer navegação para fora é bloqueada.
          onShouldStartLoadWithRequest={(request) => request.url.startsWith("about:") || (!!voice && (request.url === VOICE_ORIGIN || request.url.startsWith(`${VOICE_ORIGIN}/`)))}
          onMessage={onMessage}
          // Reserva caso a mensagem "pronta" se perca: com a página carregada, a chamada pode começar.
          onLoadEnd={() => { if (__DEV__ && voice) console.log("[vuvu-voz] app: página carregada"); setPageReady(true); }}
          onError={() => setFailed(true)}
          javaScriptEnabled
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          setSupportMultipleWindows={false}
          // Chamada de voz: microfone e áudio sem toque dentro da página (o toque foi no botão do app).
          allowsInlineMediaPlayback={!!voice}
          mediaPlaybackRequiresUserAction={!voice}
          mediaCapturePermissionGrantType={voice ? "grant" : "prompt"}
          style={[styles.web, { width, height }]}
          containerStyle={styles.web}
        />}
  </View>;
}

const styles = StyleSheet.create({ outer: { alignItems: "center", justifyContent: "center" }, web: { backgroundColor: "transparent" } });
