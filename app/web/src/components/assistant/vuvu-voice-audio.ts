/**
 * Conversões de áudio da chamada de voz: PCM 16 bits em base64, redução de taxa do microfone e volume para a boca.
 * Funções puras, sem Web Audio, para serem testadas; consumidas por vuvu-voice.ts.
 */

/** Taxa que o Gemini Live espera do microfone. */
export const VOICE_INPUT_RATE = 16_000;
/** Taxa padrão do áudio que o Gemini Live devolve quando o tipo não informa outra. */
export const VOICE_OUTPUT_RATE = 24_000;

export function floatToPcm16Base64(samples: Float32Array): string {
  const bytes = new Uint8Array(samples.length * 2);
  const view = new DataView(bytes.buffer);
  samples.forEach((sample, i) => view.setInt16(i * 2, Math.round(Math.max(-1, Math.min(1, sample)) * 32767), true));
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export function pcm16Base64ToFloat(data: string): Float32Array {
  const binary = atob(data);
  const count = binary.length >> 1;
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const value = binary.charCodeAt(i * 2) | (binary.charCodeAt(i * 2 + 1) << 8);
    out[i] = (value << 16 >> 16) / 32768;
  }
  return out;
}

/** Taxa em `audio/pcm;rate=24000`; qualquer valor fora de uma faixa razoável usa o padrão. */
export function pcmRate(mimeType: string | undefined): number {
  const rate = Number(/rate=(\d{4,6})/.exec(mimeType ?? "")?.[1]);
  return rate >= 8_000 && rate <= 96_000 ? rate : VOICE_OUTPUT_RATE;
}

/** Reduz a taxa do microfone por média de janelas (filtro simples, suficiente para voz), mantendo o resto entre blocos. */
export class Downsampler {
  private carry = new Float32Array(0);
  /** Índice absoluto da amostra de entrada em `carry[0]` e da próxima amostra de saída; sem acumular erro de ponto flutuante. */
  private base = 0;
  private emitted = 0;
  private readonly from: number;
  private readonly to: number;

  constructor(from: number, to: number = VOICE_INPUT_RATE) { this.from = Math.max(from, to); this.to = to; }

  process(input: Float32Array): Float32Array {
    const buffer = new Float32Array(this.carry.length + input.length);
    buffer.set(this.carry); buffer.set(input, this.carry.length);
    const out: number[] = [];
    for (;;) {
      const start = Math.floor(this.emitted * this.from / this.to) - this.base;
      const end = Math.max(start + 1, Math.floor((this.emitted + 1) * this.from / this.to) - this.base);
      if (end > buffer.length) break;
      let sum = 0;
      for (let i = start; i < end; i++) sum += buffer[i];
      out.push(sum / (end - start));
      this.emitted++;
    }
    const used = Math.floor(this.emitted * this.from / this.to) - this.base;
    this.carry = buffer.slice(used);
    this.base += used;
    return Float32Array.from(out);
  }
}

export function rms(samples: ArrayLike<number>): number {
  if (!samples.length) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

/** Volume da voz (rms ≈ 0,02 a 0,25) em abertura de boca de 0 a 1; abaixo do ruído a boca fecha. */
export function mouthFromRms(level: number): number {
  return level < 0.012 ? 0 : Math.min(1, Math.sqrt(level / 0.2));
}
