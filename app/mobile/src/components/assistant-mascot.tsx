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
import { VUVU_WEBVIEW_HTML, type VuvuWebviewActivity } from "./vuvu-webview-html";

// A declaração da biblioteca usa `WebView<P = undefined>` e props `WebViewProps & P`, que viram `never`
// no TypeScript estrito. O alias só corrige o tipo; o componente é o mesmo.
type WebViewHandle = Pick<WebView<object>, "injectJavaScript">;
const NativeWebView = WebView as unknown as ComponentType<WebViewProps & RefAttributes<WebViewHandle>>;

// Mesma proporção do retrato anterior, para não mudar o layout do chat.
const CELL_ASPECT = 208 / 192;

interface Props {
  width: number;
  activity?: VuvuWebviewActivity;
  /** Muda para tocar de novo a mesma reação (por exemplo, uma nova resposta). */
  reactionKey?: string | number;
}

export function AssistantMascot({ width, activity = "idle", reactionKey }: Props) {
  const { colors } = useAppTheme();
  const reduced = useWorkspaceReducedMotion();
  const [failed, setFailed] = useState(false);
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

  function onMessage(event: WebViewMessageEvent) {
    try { if (JSON.parse(event.nativeEvent.data)?.type === "fail") setFailed(true); } catch { /* mensagem desconhecida */ }
  }

  return <View
    pointerEvents="none"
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
          source={{ html }}
          originWhitelist={["about:*"]}
          // A página é local e estática: qualquer navegação para fora é bloqueada.
          onShouldStartLoadWithRequest={(request) => request.url.startsWith("about:")}
          onMessage={onMessage}
          onError={() => setFailed(true)}
          javaScriptEnabled
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          setSupportMultipleWindows={false}
          allowsInlineMediaPlayback={false}
          style={[styles.web, { width, height }]}
          containerStyle={styles.web}
        />}
  </View>;
}

const styles = StyleSheet.create({ outer: { alignItems: "center", justifyContent: "center" }, web: { backgroundColor: "transparent" } });
