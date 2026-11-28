/**
 * Sons suaves de ligação da chamada com a Vuvu, sintetizados no próprio navegador (sem arquivos):
 * chamando (tom de 425 Hz, 1 s de toque e silêncio), atender (um clique leve) e desligar (dois bipes curtos).
 * Consumido por vuvu-voice.ts; os volumes são baixos de propósito para não competir com a voz.
 */

export interface CallSounds {
  /** Começa a chamar; devolve quem interrompe o toque. */
  ring(): () => void;
  /** Clique de atender. */
  pickup(): void;
  /** Bipes de desligar; devolve a duração em ms para o áudio não ser fechado antes do fim. */
  hangup(): number;
}

/** Tom de chamada do Brasil. */
const RING_HZ = 425;
const RING_ON = 1.0;
const RING_CYCLE = 4.0;
/** Toques agendados de uma vez (cobre mais que o tempo de espera da conexão). */
const RING_COUNT = 5;
const RING_PEAK = 0.085;
const BEEP_PEAK = 0.07;
const CLICK_PEAK = 0.16;

export function createCallSounds(ctx: AudioContext): CallSounds {
  /** Tom senoidal com subida e descida suaves, para não estalar. */
  function tone(freq: number, start: number, length: number, peak: number) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "sine"; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.04);
    gain.gain.setValueAtTime(peak, start + Math.max(0.04, length - 0.06));
    gain.gain.linearRampToValueAtTime(0, start + length);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(start); osc.stop(start + length + 0.02);
    return { osc, gain };
  }

  /** Estalo curtíssimo de ruído filtrado, como o clique do fone ao atender ou desligar. */
  function click(start: number, peak: number) {
    const size = Math.max(1, Math.floor(ctx.sampleRate * 0.03));
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * 0.18));
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    filter.type = "bandpass"; filter.frequency.value = 1800; filter.Q.value = 0.7;
    gain.gain.value = peak;
    source.buffer = buffer; source.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    source.start(start);
  }

  return {
    ring() {
      const first = ctx.currentTime + 0.05;
      const rings = Array.from({ length: RING_COUNT }, (_, index) => tone(RING_HZ, first + index * RING_CYCLE, RING_ON, RING_PEAK));
      return () => {
        const now = ctx.currentTime;
        for (const { osc, gain } of rings) {
          try { gain.gain.cancelScheduledValues(now); gain.gain.setTargetAtTime(0, now, 0.02); osc.stop(now + 0.1); } catch { /* já terminou */ }
        }
      };
    },
    pickup() { click(ctx.currentTime + 0.01, CLICK_PEAK); },
    hangup() {
      const start = ctx.currentTime + 0.02;
      tone(RING_HZ, start, 0.17, BEEP_PEAK);
      tone(RING_HZ, start + 0.3, 0.17, BEEP_PEAK);
      click(start + 0.62, CLICK_PEAK * 0.8);
      return 800;
    },
  };
}
