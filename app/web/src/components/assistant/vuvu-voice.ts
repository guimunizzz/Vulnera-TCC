/**
 * Chamada de voz da Vuvu: microfone → Gemini Live (WebSocket com token efêmero) → áudio falado.
 * Roda na página do WebView; só fala com o endereço e o token que a API do Vulnera entregou. Não grava
 * nem guarda áudio. Informa o estado da chamada e o volume da fala (para a boca) por callbacks.
 */
import { Downsampler, VOICE_INPUT_RATE, floatToPcm16Base64, mouthFromRms, pcm16Base64ToFloat, pcmRate, rms } from "./vuvu-voice-audio";

export type VoiceState = "connecting" | "listening" | "thinking" | "speaking" | "ended";
export type VoiceErrorCode = "invalid-session" | "unsupported" | "audio-locked" | "mic-denied" | "connection" | "timeout";
export interface VoiceSession { token: string; url: string; setup: Record<string, unknown>; maxSeconds: number }
export interface VoiceCallbacks {
  onState(state: VoiceState): void;
  /** Abertura da boca (0 a 1) enquanto o áudio da Vuvu toca. */
  onMouth(level: number): void;
  onError(code: VoiceErrorCode): void;
}
export interface VoiceOptions {
  /** Deixa a pessoa interromper a Vuvu falando. Desligado, o microfone fica mudo enquanto ela fala (evita eco no alto-falante). */
  bargeIn?: boolean;
}

/** Ambiente do navegador, substituível nos testes. */
export interface VoiceEnvironment {
  secure: boolean;
  createAudioContext(): AudioContext;
  getMicrophone(): Promise<MediaStream>;
  createSocket(url: string): WebSocket;
  now(): number;
  schedule(callback: FrameRequestCallback): number;
  cancel(handle: number): void;
}

const SOCKET_PREFIX = "wss://generativelanguage.googleapis.com/ws/";
const TOKEN = /^auth_tokens\/[A-Za-z0-9_-]{8,512}$/;
/** Mais alto que isso no microfone conta como a pessoa falando. */
const SPEECH_LEVEL = 0.02;
/** Silêncio depois da fala da pessoa que faz a Vuvu "pensar" até a primeira resposta. */
const THINK_AFTER_MS = 800;
const WORKLET = "class C extends AudioWorkletProcessor{constructor(){super();this.b=[];this.n=0}process(i){const c=i[0]&&i[0][0];if(c){this.b.push(c.slice(0));this.n+=c.length;if(this.n>=2048){const o=new Float32Array(this.n);let p=0;for(const x of this.b){o.set(x,p);p+=x.length}this.port.postMessage(o,[o.buffer]);this.b=[];this.n=0}}return true}}registerProcessor('vuvu-capture',C)";

export const browserEnvironment: VoiceEnvironment = {
  secure: typeof window !== "undefined" && window.isSecureContext,
  createAudioContext: () => new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)(),
  getMicrophone: () => navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }),
  createSocket: (url) => new WebSocket(url),
  now: () => performance.now(),
  schedule: (callback) => requestAnimationFrame(callback),
  cancel: (handle) => cancelAnimationFrame(handle),
};

export class VuvuVoice {
  private ctx: AudioContext | null = null;
  private socket: WebSocket | null = null;
  private stream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private sources = new Set<AudioBufferSourceNode>();
  private nextTime = 0;
  private state: VoiceState | null = null;
  private turnDone = false;
  private streaming = false;
  private userSpoke = false;
  private lastSpeechAt = 0;
  private frame = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private stopped = true;
  private cleanups: (() => void)[] = [];
  private level = new Float32Array(512);

  constructor(private readonly callbacks: VoiceCallbacks, private readonly options: VoiceOptions = {}, private readonly env: VoiceEnvironment = browserEnvironment) {}

  get active() { return !this.stopped; }

  async start(session: VoiceSession): Promise<void> {
    if (!this.stopped) return;
    this.stopped = false; this.turnDone = false; this.streaming = false; this.userSpoke = false; this.state = null;
    if (!this.validSession(session)) return this.fail("invalid-session");
    if (!this.env.secure) return this.fail("unsupported");
    this.setState("connecting");
    try {
      this.ctx = this.env.createAudioContext();
      // Sem gesto do usuário dentro da página o iOS pode manter o áudio bloqueado: avisamos em vez de ficar mudo.
      await this.ctx.resume();
      if (this.ctx.state !== "running") return this.fail("audio-locked");
    } catch { return this.fail("unsupported"); }
    try { this.stream = await this.env.getMicrophone(); } catch { return this.fail("mic-denied"); }
    if (this.stopped) return this.release();

    this.analyser = this.ctx.createAnalyser(); this.analyser.fftSize = 512;
    this.analyser.connect(this.ctx.destination);
    const socket = this.socket = this.env.createSocket(`${session.url}?access_token=${encodeURIComponent(session.token)}`);
    socket.onopen = () => socket.send(JSON.stringify({ setup: session.setup }));
    socket.onmessage = (event) => { void this.read(event.data); };
    socket.onerror = () => { if (!this.stopped) this.fail("connection"); };
    socket.onclose = () => { if (!this.stopped) this.fail("connection"); };
    this.timer = setTimeout(() => this.finish("timeout"), session.maxSeconds * 1000);
    this.frame = this.env.schedule(this.tick);
  }

  stop() { if (!this.stopped) this.finish(null); }

  private validSession(session: VoiceSession): boolean {
    return !!session && typeof session.token === "string" && TOKEN.test(session.token) && typeof session.url === "string" && session.url.startsWith(SOCKET_PREFIX)
      && !!session.setup && typeof session.setup === "object" && Number.isFinite(session.maxSeconds) && session.maxSeconds >= 5 && session.maxSeconds <= 1800;
  }

  private setState(state: VoiceState) {
    if (this.state === state) return;
    this.state = state; this.callbacks.onState(state);
  }

  private fail(code: VoiceErrorCode) { this.finish(code); }

  private finish(error: VoiceErrorCode | null) {
    if (this.stopped) return;
    this.stopped = true;
    this.release();
    this.callbacks.onMouth(0);
    if (error) this.callbacks.onError(error);
    this.state = null;
    this.setState("ended");
  }

  private release() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.frame) this.env.cancel(this.frame);
    this.frame = 0;
    this.stopSpeech();
    for (const cleanup of this.cleanups.splice(0)) { try { cleanup(); } catch { /* já liberado */ } }
    if (this.socket) { this.socket.onopen = this.socket.onmessage = this.socket.onerror = this.socket.onclose = null; try { this.socket.close(); } catch { /* já fechado */ } }
    this.stream?.getTracks().forEach((track) => track.stop());
    void this.ctx?.close().catch(() => undefined);
    this.socket = null; this.stream = null; this.ctx = null; this.analyser = null; this.streaming = false;
  }

  private async read(data: unknown) {
    try {
      const text = typeof data === "string" ? data : data instanceof Blob ? await data.text() : new TextDecoder().decode(data as ArrayBuffer);
      if (this.stopped) return;
      this.handle(JSON.parse(text) as ServerMessage);
    } catch { /* mensagem que não é JSON do provedor */ }
  }

  private handle(message: ServerMessage) {
    if (message.setupComplete !== undefined && !this.streaming) { this.beginCapture(); this.setState("listening"); }
    if (message.goAway) { this.finish(null); return; }
    const content = message.serverContent;
    if (!content) return;
    if (content.interrupted) { this.stopSpeech(); this.setState("listening"); }
    for (const part of content.modelTurn?.parts ?? []) {
      const audio = part.inlineData;
      if (audio?.data && (audio.mimeType ?? "audio/pcm").startsWith("audio/pcm")) this.play(audio.data, pcmRate(audio.mimeType));
    }
    if (content.turnComplete) this.turnDone = true;
  }

  private play(data: string, rate: number) {
    const ctx = this.ctx, analyser = this.analyser;
    if (!ctx || !analyser || this.stopped) return;
    const samples = pcm16Base64ToFloat(data);
    if (!samples.length) return;
    const buffer = ctx.createBuffer(1, samples.length, rate);
    buffer.getChannelData(0).set(samples);
    const source = ctx.createBufferSource();
    source.buffer = buffer; source.connect(analyser);
    // Encadeia os trechos sem pausa; se o áudio atrasou, recomeça um pouco à frente do relógio.
    this.nextTime = Math.max(this.nextTime, ctx.currentTime + 0.03);
    source.start(this.nextTime);
    this.nextTime += buffer.duration;
    this.sources.add(source);
    source.onended = () => this.sources.delete(source);
    this.turnDone = false; this.userSpoke = false;
    this.setState("speaking");
  }

  private stopSpeech() {
    for (const source of this.sources) { try { source.stop(); } catch { /* já terminou */ } }
    this.sources.clear(); this.nextTime = 0; this.callbacks.onMouth(0);
  }

  private beginCapture() {
    const ctx = this.ctx, stream = this.stream;
    if (!ctx || !stream) return;
    this.streaming = true;
    const source = ctx.createMediaStreamSource(stream);
    const down = new Downsampler(ctx.sampleRate, VOICE_INPUT_RATE);
    const send = (block: Float32Array) => {
      if (this.stopped || !this.socket || this.socket.readyState !== 1) return;
      const level = rms(block), now = this.env.now();
      if (level > SPEECH_LEVEL) { this.userSpoke = true; this.lastSpeechAt = now; }
      // Sem interrupção, o microfone não é enviado enquanto a Vuvu fala.
      if (this.state === "speaking" && this.options.bargeIn === false) return;
      const pcm = down.process(block);
      if (pcm.length) this.socket.send(JSON.stringify({ realtimeInput: { audio: { data: floatToPcm16Base64(pcm), mimeType: `audio/pcm;rate=${VOICE_INPUT_RATE}` } } }));
    };
    const mute = ctx.createGain(); mute.gain.value = 0;
    if (ctx.audioWorklet) {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
      void ctx.audioWorklet.addModule(url).then(() => {
        URL.revokeObjectURL(url);
        if (this.stopped || !this.ctx) return;
        const node = new AudioWorkletNode(ctx, "vuvu-capture");
        node.port.onmessage = (event: MessageEvent<Float32Array>) => send(event.data);
        // O nó precisa estar ligado ao destino para processar; o ganho zero evita ouvir o próprio microfone.
        source.connect(node); node.connect(mute); mute.connect(ctx.destination);
        this.cleanups.push(() => { node.port.onmessage = null; node.disconnect(); mute.disconnect(); source.disconnect(); });
      }).catch(() => this.fail("unsupported"));
    } else {
      const node = ctx.createScriptProcessor(4096, 1, 1);
      node.onaudioprocess = (event) => send(new Float32Array(event.inputBuffer.getChannelData(0)));
      source.connect(node); node.connect(mute); mute.connect(ctx.destination);
      this.cleanups.push(() => { node.onaudioprocess = null; node.disconnect(); mute.disconnect(); source.disconnect(); });
    }
  }

  /** A cada quadro: volume da fala para a boca e transição entre ouvir, pensar e falar. */
  private tick = () => {
    if (this.stopped) return;
    const ctx = this.ctx, now = this.env.now();
    if (ctx && this.state === "speaking") {
      const drained = this.sources.size === 0 && ctx.currentTime >= this.nextTime;
      if (this.turnDone && drained) { this.callbacks.onMouth(0); this.setState("listening"); }
      else if (this.analyser) { this.analyser.getFloatTimeDomainData(this.level); this.callbacks.onMouth(mouthFromRms(rms(this.level))); }
    } else if (this.state === "listening" && this.userSpoke && now - this.lastSpeechAt > THINK_AFTER_MS) this.setState("thinking");
    this.frame = this.env.schedule(this.tick);
  };
}

interface ServerMessage {
  setupComplete?: unknown;
  goAway?: unknown;
  serverContent?: {
    interrupted?: boolean;
    turnComplete?: boolean;
    modelTurn?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] };
  };
}
