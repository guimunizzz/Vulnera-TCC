/**
 * Confere o protocolo da chamada de voz da Vuvu com microfone, áudio e WebSocket simulados:
 * validação da sessão, envio da configuração e do microfone, reprodução, interrupção e encerramento.
 * Nada de rede ou de Gemini real; consumido pelo Vitest.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { floatToPcm16Base64 } from "./vuvu-voice-audio";
import { GREETING_PROMPT, VuvuVoice, type VoiceCallbacks, type VoiceEnvironment, type VoiceSession } from "./vuvu-voice";

const SESSION: VoiceSession = {
  token: "auth_tokens/synthetic-token-0001",
  url: "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained",
  setup: { model: "models/fixture" },
  maxSeconds: 60,
};

class FakeSocket {
  readyState = 1; sent: string[] = []; closed = false;
  onopen: (() => void) | null = null; onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null; onclose: (() => void) | null = null;
  constructor(readonly url: string) {}
  send(data: string) { this.sent.push(data); }
  close() { this.closed = true; }
  receive(message: unknown) { this.onmessage?.({ data: JSON.stringify(message) }); }
}

function setup(over: Partial<VoiceEnvironment> = {}, state: AudioContextState = "running") {
  const sockets: FakeSocket[] = [];
  const sources: { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; onended: (() => void) | null }[] = [];
  const processors: { onaudioprocess: ((event: { inputBuffer: { getChannelData: () => Float32Array } }) => void) | null }[] = [];
  const frames: FrameRequestCallback[] = [];
  const clock = { now: 0 };
  const ctx = {
    state, sampleRate: 48_000, currentTime: 0, destination: {},
    resume: vi.fn().mockResolvedValue(undefined), close: vi.fn().mockResolvedValue(undefined),
    createAnalyser: () => ({ fftSize: 0, connect: vi.fn(), getFloatTimeDomainData: (a: Float32Array) => a.fill(0.1) }),
    createBuffer: (_c: number, length: number, rate: number) => ({ duration: length / rate, getChannelData: () => new Float32Array(length) }),
    createBufferSource: () => { const s = { connect: vi.fn(), start: vi.fn(), stop: vi.fn(), buffer: null, onended: null as (() => void) | null }; sources.push(s); return s; },
    createMediaStreamSource: () => ({ connect: vi.fn(), disconnect: vi.fn() }),
    createGain: () => ({ gain: { value: 1 }, connect: vi.fn(), disconnect: vi.fn() }),
    createScriptProcessor: () => { const p = { onaudioprocess: null, connect: vi.fn(), disconnect: vi.fn() }; processors.push(p); return p; },
  };
  const track = { stop: vi.fn() };
  const calls = { state: vi.fn(), mouth: vi.fn(), error: vi.fn(), step: vi.fn() };
  const callbacks: VoiceCallbacks = { onState: calls.state, onMouth: calls.mouth, onError: calls.error, onStep: calls.step };
  const gesture: { handler: (() => void) | null } = { handler: null };
  const env: VoiceEnvironment = {
    secure: true,
    createAudioContext: () => ctx as unknown as AudioContext,
    getMicrophone: () => Promise.resolve({ getTracks: () => [track] } as unknown as MediaStream),
    createSocket: (url) => { const s = new FakeSocket(url); sockets.push(s); return s as unknown as WebSocket; },
    now: () => clock.now,
    schedule: (cb) => frames.push(cb),
    cancel: () => undefined,
    onUserGesture: (handler) => { gesture.handler = handler; return () => { gesture.handler = null; }; },
    unlockMs: { quick: 1500, tap: 25_000 }, micMs: 20_000, connectMs: 15_000,
    ...over,
  };
  const frame = () => { const cb = frames.pop(); cb?.(0); };
  const ready = async (voice: VuvuVoice) => {
    await voice.start(SESSION);
    sockets[0].onopen?.(); sockets[0].receive({ setupComplete: {} });
    await vi.waitFor(() => expect(calls.state).toHaveBeenLastCalledWith("listening"));
  };
  return { ctx, sockets, sources, processors, calls, callbacks, env, track, clock, frame, ready, gesture };
}
const audio = (rate = 24_000) => ({ serverContent: { modelTurn: { parts: [{ inlineData: { mimeType: `audio/pcm;rate=${rate}`, data: floatToPcm16Base64(new Float32Array(2400).fill(0.1)) } }] } } });

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe("VuvuVoice", () => {
  it.each([
    ["token fora do formato", { ...SESSION, token: "x y" }],
    ["endereço de outro host", { ...SESSION, url: "wss://evil.example/ws/" }],
    ["sem configuração", { ...SESSION, setup: undefined as unknown as Record<string, unknown> }],
    ["duração absurda", { ...SESSION, maxSeconds: 99_999 }],
  ])("recusa sessão inválida (%s) sem abrir conexão", async (_name, session) => {
    const t = setup();
    await new VuvuVoice(t.callbacks, {}, t.env).start(session);
    expect(t.calls.error).toHaveBeenCalledWith("invalid-session");
    expect(t.sockets).toHaveLength(0);
  });

  it("exige contexto seguro", async () => {
    const insecure = setup({ secure: false });
    await new VuvuVoice(insecure.callbacks, {}, insecure.env).start(SESSION);
    expect(insecure.calls.error).toHaveBeenCalledWith("unsupported");
  });

  it("sem toque, o áudio bloqueado vira erro em vez de ficar preso", async () => {
    vi.useRealTimers();
    const locked = setup({ unlockMs: { quick: 5, tap: 30 } }, "suspended");
    await new VuvuVoice(locked.callbacks, {}, locked.env).start(SESSION);
    expect(locked.calls.step).toHaveBeenCalledWith("audio-tap");
    expect(locked.calls.error).toHaveBeenCalledWith("audio-locked");
    expect(locked.sockets).toHaveLength(0);
    vi.useFakeTimers();
  });

  it("pede um toque e continua a chamada quando o áudio é liberado", async () => {
    vi.useRealTimers();
    const t = setup({ unlockMs: { quick: 5, tap: 3000 } }, "suspended");
    (t.ctx as { resume: unknown }).resume = vi.fn(() => { if (t.gesture.handler === null) return Promise.resolve(); (t.ctx as { state: string }).state = "running"; return Promise.resolve(); });
    const started = new VuvuVoice(t.callbacks, {}, t.env).start(SESSION);
    await vi.waitFor(() => expect(t.calls.step).toHaveBeenCalledWith("audio-tap"));
    await new Promise((resolve) => setTimeout(resolve, 20));
    t.gesture.handler?.();
    await started;
    expect(t.calls.step).toHaveBeenCalledWith("audio-ok");
    expect(t.calls.error).not.toHaveBeenCalled();
    expect(t.sockets).toHaveLength(1);
    expect(t.gesture.handler).toBeNull();
    vi.useFakeTimers();
  });

  it("desiste se o microfone não responder", async () => {
    vi.useRealTimers();
    const t = setup({ getMicrophone: () => new Promise<MediaStream>(() => undefined), micMs: 10 });
    await new VuvuVoice(t.callbacks, {}, t.env).start(SESSION);
    expect(t.calls.error).toHaveBeenCalledWith("mic-denied");
    expect(t.sockets).toHaveLength(0);
    vi.useFakeTimers();
  });

  it("avisa se a conexão não ficar pronta a tempo e informa o motivo do fechamento", async () => {
    const slow = setup(); const voice = new VuvuVoice(slow.callbacks, {}, slow.env);
    await voice.start(SESSION);
    slow.sockets[0].onopen?.();
    expect(slow.calls.step).toHaveBeenCalledWith("socket-open");
    vi.advanceTimersByTime(15_000);
    expect(slow.calls.step).toHaveBeenCalledWith("connect-timeout");
    expect(slow.calls.error).toHaveBeenCalledWith("connection");
    const closed = setup(); await new VuvuVoice(closed.callbacks, {}, closed.env).start(SESSION);
    (closed.sockets[0].onclose as unknown as (event: unknown) => void)({ code: 1008, reason: "token recusado" });
    expect(closed.calls.step).toHaveBeenCalledWith("socket-close-1008 token recusado");
    expect(closed.calls.error).toHaveBeenCalledWith("connection");
  });

  it("informa quando o microfone é negado", async () => {
    const t = setup({ getMicrophone: () => Promise.reject(new Error("denied")) });
    await new VuvuVoice(t.callbacks, {}, t.env).start(SESSION);
    expect(t.calls.error).toHaveBeenCalledWith("mic-denied");
    expect(t.sockets).toHaveLength(0);
  });

  it("conecta com o token, envia a configuração e só escuta depois do setupComplete", async () => {
    const t = setup(); const voice = new VuvuVoice(t.callbacks, {}, t.env);
    await voice.start(SESSION);
    expect(t.calls.state).toHaveBeenLastCalledWith("connecting");
    expect(t.sockets[0].url).toBe(`${SESSION.url}?access_token=auth_tokens%2Fsynthetic-token-0001`);
    t.sockets[0].onopen?.();
    expect(JSON.parse(t.sockets[0].sent[0])).toEqual({ setup: SESSION.setup });
    expect(t.processors).toHaveLength(0);
    t.sockets[0].receive({ setupComplete: {} });
    await vi.waitFor(() => expect(t.calls.state).toHaveBeenLastCalledWith("listening"));
    expect(t.processors).toHaveLength(1);
  });

  it("envia o microfone em PCM de 16 kHz", async () => {
    const t = setup(); await t.ready(new VuvuVoice(t.callbacks, {}, t.env));
    t.processors[0].onaudioprocess?.({ inputBuffer: { getChannelData: () => new Float32Array(4800).fill(0.25) } });
    const message = JSON.parse(t.sockets[0].sent[1]);
    expect(message.realtimeInput.audio.mimeType).toBe("audio/pcm;rate=16000");
    expect(atob(message.realtimeInput.audio.data).length).toBe(1600 * 2);
  });

  it("com greet, a Vuvu fala primeiro: envia a saudação como texto logo após o setupComplete", async () => {
    const t = setup(); await t.ready(new VuvuVoice(t.callbacks, { greet: true }, t.env));
    expect(JSON.parse(t.sockets[0].sent[1])).toEqual({ realtimeInput: { text: GREETING_PROMPT } });
    const calm = setup(); await calm.ready(new VuvuVoice(calm.callbacks, {}, calm.env));
    expect(calm.sockets[0].sent).toHaveLength(1);
  });

  it("mudo não envia o microfone e voltar a falar retoma o envio", async () => {
    const t = setup(); const voice = new VuvuVoice(t.callbacks, {}, t.env); await t.ready(voice);
    const block = { inputBuffer: { getChannelData: () => new Float32Array(4800).fill(0.3) } };
    voice.setMuted(true);
    t.processors[0].onaudioprocess?.(block);
    expect(t.sockets[0].sent).toHaveLength(1);
    voice.setMuted(false);
    t.processors[0].onaudioprocess?.(block);
    expect(t.sockets[0].sent).toHaveLength(2);
  });

  it("chama antes de atender: só abre o microfone e cumprimenta depois do tempo mínimo de toque", async () => {
    const stopRing = vi.fn();
    const sounds = { ring: vi.fn(() => stopRing), pickup: vi.fn(), hangup: vi.fn(() => 800) };
    const clock = { now: 0 };
    const t = setup({ createSounds: () => sounds, minRingMs: 1800, now: () => clock.now });
    const voice = new VuvuVoice(t.callbacks, { greet: true }, t.env);
    await voice.start(SESSION);
    expect(sounds.ring).toHaveBeenCalledTimes(1);
    t.sockets[0].onopen?.(); clock.now = 400; t.sockets[0].receive({ setupComplete: {} });
    expect(t.calls.state).toHaveBeenLastCalledWith("connecting");
    expect(t.processors).toHaveLength(0);
    expect(sounds.pickup).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1400);
    expect(stopRing).toHaveBeenCalled();
    expect(sounds.pickup).toHaveBeenCalledTimes(1);
    expect(t.calls.state).toHaveBeenLastCalledWith("listening");
    expect(t.processors).toHaveLength(1);
    expect(JSON.parse(t.sockets[0].sent[1])).toEqual({ realtimeInput: { text: GREETING_PROMPT } });
  });

  it("atende na hora se a conexão já demorou mais que o tempo mínimo de toque", async () => {
    const sounds = { ring: vi.fn(() => vi.fn()), pickup: vi.fn(), hangup: vi.fn(() => 800) };
    const clock = { now: 0 };
    const t = setup({ createSounds: () => sounds, minRingMs: 1800, now: () => clock.now });
    await new VuvuVoice(t.callbacks, {}, t.env).start(SESSION);
    t.sockets[0].onopen?.(); clock.now = 3000; t.sockets[0].receive({ setupComplete: {} });
    expect(t.calls.state).toHaveBeenLastCalledWith("listening");
    expect(sounds.pickup).toHaveBeenCalledTimes(1);
  });

  it("ao desligar toca os bipes e só fecha o áudio depois deles; erro fecha na hora e sem bipes", async () => {
    const sounds = { ring: vi.fn(() => vi.fn()), pickup: vi.fn(), hangup: vi.fn(() => 800) };
    const t = setup({ createSounds: () => sounds, minRingMs: 0 });
    const voice = new VuvuVoice(t.callbacks, {}, t.env); await t.ready(voice);
    voice.stop();
    expect(sounds.hangup).toHaveBeenCalledTimes(1);
    expect(t.ctx.close).not.toHaveBeenCalled();
    expect(t.calls.state).toHaveBeenLastCalledWith("ended");
    vi.advanceTimersByTime(800);
    expect(t.ctx.close).toHaveBeenCalled();

    const bad = setup({ createSounds: () => sounds, minRingMs: 0 });
    await bad.ready(new VuvuVoice(bad.callbacks, {}, bad.env));
    bad.sockets[0].onclose?.();
    expect(sounds.hangup).toHaveBeenCalledTimes(1);
    expect(bad.ctx.close).toHaveBeenCalled();
  });

  it("falha de som não derruba a chamada", async () => {
    const t = setup({ createSounds: () => { throw new Error("sem som"); } });
    await t.ready(new VuvuVoice(t.callbacks, {}, t.env));
    expect(t.calls.error).not.toHaveBeenCalled();
  });

  it("toca a resposta, abre a boca pelo volume e volta a ouvir quando o turno acaba", async () => {
    const t = setup(); await t.ready(new VuvuVoice(t.callbacks, {}, t.env));
    t.sockets[0].receive(audio());
    await vi.waitFor(() => expect(t.calls.state).toHaveBeenLastCalledWith("speaking"));
    expect(t.sources[0].start).toHaveBeenCalled();
    t.frame();
    expect(t.calls.mouth.mock.calls.at(-1)?.[0]).toBeGreaterThan(0.3);
    t.sockets[0].receive({ serverContent: { turnComplete: true } });
    await vi.waitFor(() => expect(t.calls.state).toHaveBeenLastCalledWith("speaking"));
    t.ctx.currentTime = 10; t.sources[0].onended?.();
    t.frame();
    expect(t.calls.state).toHaveBeenLastCalledWith("listening");
    expect(t.calls.mouth).toHaveBeenLastCalledWith(0);
  });

  it("para a fala e volta a ouvir quando a pessoa interrompe", async () => {
    const t = setup(); await t.ready(new VuvuVoice(t.callbacks, {}, t.env));
    t.sockets[0].receive(audio());
    await vi.waitFor(() => expect(t.calls.state).toHaveBeenLastCalledWith("speaking"));
    t.sockets[0].receive({ serverContent: { interrupted: true } });
    await vi.waitFor(() => expect(t.calls.state).toHaveBeenLastCalledWith("listening"));
    expect(t.sources[0].stop).toHaveBeenCalled();
    expect(t.calls.mouth).toHaveBeenLastCalledWith(0);
  });

  it("fica pensando depois que a pessoa para de falar e até a resposta chegar", async () => {
    const t = setup(); await t.ready(new VuvuVoice(t.callbacks, {}, t.env));
    t.clock.now = 1000;
    t.processors[0].onaudioprocess?.({ inputBuffer: { getChannelData: () => new Float32Array(4800).fill(0.3) } });
    t.clock.now = 1500; t.frame();
    expect(t.calls.state).toHaveBeenLastCalledWith("listening");
    t.clock.now = 2000; t.frame();
    expect(t.calls.state).toHaveBeenLastCalledWith("thinking");
  });

  it("sem interrupção, não envia o microfone enquanto a Vuvu fala", async () => {
    const t = setup(); await t.ready(new VuvuVoice(t.callbacks, { bargeIn: false }, t.env));
    t.sockets[0].receive(audio());
    await vi.waitFor(() => expect(t.calls.state).toHaveBeenLastCalledWith("speaking"));
    const before = t.sockets[0].sent.length;
    t.processors[0].onaudioprocess?.({ inputBuffer: { getChannelData: () => new Float32Array(4800).fill(0.3) } });
    expect(t.sockets[0].sent).toHaveLength(before);
  });

  it("encerra ao desligar, libera microfone e conexão e não reage a mensagens tardias", async () => {
    const t = setup(); const voice = new VuvuVoice(t.callbacks, {}, t.env);
    await t.ready(voice);
    const socket = t.sockets[0];
    voice.stop();
    expect(voice.active).toBe(false);
    expect(socket.closed).toBe(true);
    expect(t.track.stop).toHaveBeenCalled();
    expect(t.ctx.close).toHaveBeenCalled();
    expect(t.calls.state).toHaveBeenLastCalledWith("ended");
    expect(t.calls.error).not.toHaveBeenCalled();
    t.calls.state.mockClear();
    socket.onmessage?.({ data: JSON.stringify(audio()) });
    expect(t.calls.state).not.toHaveBeenCalled();
  });

  it("encerra por tempo e avisa quando a conexão cai", async () => {
    const timed = setup(); await timed.ready(new VuvuVoice(timed.callbacks, {}, timed.env));
    vi.advanceTimersByTime(60_000);
    expect(timed.calls.error).toHaveBeenCalledWith("timeout");
    expect(timed.calls.state).toHaveBeenLastCalledWith("ended");
    const dropped = setup(); await dropped.ready(new VuvuVoice(dropped.callbacks, {}, dropped.env));
    dropped.sockets[0].onclose?.();
    expect(dropped.calls.error).toHaveBeenCalledWith("connection");
  });

  it("aceita uma nova chamada depois de encerrar", async () => {
    const t = setup(); const voice = new VuvuVoice(t.callbacks, {}, t.env);
    await t.ready(voice); voice.stop();
    await voice.start(SESSION);
    expect(t.sockets).toHaveLength(2);
    expect(voice.active).toBe(true);
  });
});
