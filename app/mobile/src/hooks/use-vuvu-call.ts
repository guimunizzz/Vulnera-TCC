/**
 * Controla a chamada de voz com a Vuvu: pede a sessão à API, libera o microfone no Android e acompanha
 * os estados que a página do WebView informa. Nenhum áudio passa por aqui; consumido pelo assistente.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { PermissionsAndroid, Platform } from "react-native";
import axios from "axios";
import { assistantApi } from "../api/assistant.api";
import type { AssistantScreen } from "../lib/assistant-context";
import { isCallConnected, isVoiceSession, voiceErrorMessage, voiceRequestErrorMessage, type VoiceSession, type VuvuCallState, type VuvuPageMessage } from "../lib/vuvu-call";

export function useVuvuCall(screen: AssistantScreen) {
  const [state, setState] = useState<VuvuCallState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<VoiceSession | null>(null);
  const [step, setStep] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const request = useRef<AbortController | null>(null);
  const failed = useRef(false);
  // A voz roda no WebView; na web do Expo a página fica num iframe isolado, sem microfone.
  const supported = Platform.OS !== "web";

  const reset = useCallback(() => {
    request.current?.abort(); request.current = null; failed.current = false;
    setSession(null); setError(null); setState("idle"); setMuted(false); setElapsed(0);
  }, []);

  const fail = useCallback((message: string) => {
    request.current = null; failed.current = true;
    setSession(null); setError(message); setState("error"); setMuted(false);
  }, []);

  const start = useCallback(async () => {
    if (!supported || request.current || (state !== "idle" && state !== "error")) return;
    const controller = new AbortController(); request.current = controller;
    failed.current = false; setError(null); setSession(null); setStep(null); setElapsed(0); setMuted(false); setState("requesting");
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
    if (message.type === "voice-step") {
      // Etapas só aparecem no terminal do Expo, em desenvolvimento; o iOS pode pedir um toque para liberar o áudio.
      if (__DEV__) { console.log(`[vuvu-voz] ${message.step}`); setStep(message.step); }
      if (message.step === "audio-tap") setState((current) => current === "connecting" ? "unlock" : current);
      else if (message.step === "audio-ok") setState((current) => current === "unlock" ? "connecting" : current);
      return;
    }
    if (message.type !== "voice" || failed.current) return;
    // A página avisa "ended" ao terminar (por quem desligou, tempo ou erro); sem erro, a tela volta ao chat.
    if (message.state === "ended") return reset();
    setState(message.state);
  }, [fail, reset]);

  // Rede de segurança: se a página não avançar em 45 s, a chamada falha com uma mensagem em vez de ficar presa.
  useEffect(() => {
    if (state !== "connecting" && state !== "unlock") return;
    const timer = setTimeout(() => fail(voiceErrorMessage("stuck")), 45_000);
    return () => clearTimeout(timer);
  }, [state, fail]);

  // O cronômetro conta só a chamada atendida e continua nas trocas entre ouvir, pensar e falar.
  const connected = isCallConnected(state);
  useEffect(() => {
    if (!connected) return;
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [connected]);

  const toggleMute = useCallback(() => setMuted((value) => !value), []);

  useEffect(() => () => { request.current?.abort(); }, []);

  return { state, error, session, step: __DEV__ ? step : null, muted, elapsed, supported, active: state !== "idle", start, end: reset, toggleMute, onMessage };
}
