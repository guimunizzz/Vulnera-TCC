/**
 * Controla a chamada de voz com a Vuvu: pede a sessão à API, libera o microfone no Android e acompanha
 * os estados que a página do WebView informa. Nenhum áudio passa por aqui; consumido pelo assistente.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { PermissionsAndroid, Platform } from "react-native";
import axios from "axios";
import { assistantApi } from "../api/assistant.api";
import type { AssistantScreen } from "../lib/assistant-context";
import { isVoiceSession, voiceErrorMessage, voiceRequestErrorMessage, type VoiceSession, type VuvuCallState, type VuvuPageMessage } from "../lib/vuvu-call";

export function useVuvuCall(screen: AssistantScreen) {
  const [state, setState] = useState<VuvuCallState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<VoiceSession | null>(null);
  const request = useRef<AbortController | null>(null);
  const failed = useRef(false);
  // A voz roda no WebView; na web do Expo a página fica num iframe isolado, sem microfone.
  const supported = Platform.OS !== "web";

  const reset = useCallback(() => {
    request.current?.abort(); request.current = null; failed.current = false;
    setSession(null); setError(null); setState("idle");
  }, []);

  const fail = useCallback((message: string) => {
    request.current = null; failed.current = true;
    setSession(null); setError(message); setState("error");
  }, []);

  const start = useCallback(async () => {
    if (!supported || request.current || (state !== "idle" && state !== "error")) return;
    const controller = new AbortController(); request.current = controller;
    failed.current = false; setError(null); setSession(null); setState("requesting");
    try {
      if (Platform.OS === "android") {
        const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
        if (controller.signal.aborted) return;
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) return fail(voiceErrorMessage("mic-denied"));
      }
      const next = await assistantApi.voiceSession(screen, controller.signal);
      if (controller.signal.aborted) return;
      if (!isVoiceSession(next)) return fail(voiceRequestErrorMessage(undefined));
      request.current = null;
      setSession(next); setState("connecting");
    } catch (failure) {
      if (controller.signal.aborted) return;
      fail(voiceRequestErrorMessage(axios.isAxiosError(failure) ? failure.response?.status : undefined));
    }
  }, [fail, screen, state, supported]);

  const onMessage = useCallback((message: VuvuPageMessage) => {
    if (message.type === "fail") return fail(voiceErrorMessage("unsupported"));
    if (message.type === "voice-error") return fail(voiceErrorMessage(message.code));
    if (message.type !== "voice" || failed.current) return;
    // A página avisa "ended" ao terminar (por quem desligou, tempo ou erro); sem erro, a tela volta ao chat.
    if (message.state === "ended") return reset();
    setState(message.state);
  }, [fail, reset]);

  useEffect(() => () => { request.current?.abort(); }, []);

  return { state, error, session, supported, active: state !== "idle", start, end: reset, onMessage };
}
