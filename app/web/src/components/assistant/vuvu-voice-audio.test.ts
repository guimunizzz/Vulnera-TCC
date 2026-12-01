/**
 * Confere as conversões de áudio da chamada de voz: PCM em base64, redução de taxa e volume da boca.
 * Funções puras, sem navegador nem rede; consumido pelo Vitest.
 */
import { describe, expect, it } from "vitest";
import { Downsampler, floatToPcm16Base64, mouthFromRms, pcm16Base64ToFloat, pcmRate, rms } from "./vuvu-voice-audio";

describe("PCM 16 bits em base64", () => {
  it("ida e volta preserva a onda e limita o que passa de 1", () => {
    const original = Float32Array.from([0, 0.5, -0.5, 1, -1, 2, -2]);
    const back = pcm16Base64ToFloat(floatToPcm16Base64(original));
    expect(back).toHaveLength(original.length);
    [0, 0.5, -0.5, 1, -1, 1, -1].forEach((value, i) => expect(back[i]).toBeCloseTo(value, 3));
  });

  it("codifica em little-endian de 16 bits", () => {
    // 0x4000 = 16384 ≈ 0,5; bytes 00 40 → "AEA=" não: confere pelo retorno.
    const bytes = Uint8Array.from(atob(floatToPcm16Base64(Float32Array.from([0.5]))), (c) => c.charCodeAt(0));
    expect(bytes).toHaveLength(2);
    expect(bytes[0] | (bytes[1] << 8)).toBe(16384);
  });

  it("aguenta blocos grandes sem estourar a pilha", () => {
    const big = new Float32Array(200_000).fill(0.25);
    expect(pcm16Base64ToFloat(floatToPcm16Base64(big))).toHaveLength(200_000);
  });
});

describe("taxa do áudio", () => {
  it("lê a taxa do tipo e usa 24 kHz quando falta ou é absurda", () => {
    expect(pcmRate("audio/pcm;rate=24000")).toBe(24_000);
    expect(pcmRate("audio/pcm;rate=16000")).toBe(16_000);
    expect(pcmRate("audio/pcm")).toBe(24_000);
    expect(pcmRate(undefined)).toBe(24_000);
    expect(pcmRate("audio/pcm;rate=999999")).toBe(24_000);
  });
});

describe("Downsampler", () => {
  it("reduz 48 kHz para 16 kHz tirando a média de cada trio", () => {
    const out = new Downsampler(48_000, 16_000).process(Float32Array.from([0, 3, 6, 9, 12, 15]));
    expect(Array.from(out)).toEqual([3, 12]);
  });

  it("mantém a continuidade entre blocos de qualquer tamanho", () => {
    const signal = Float32Array.from({ length: 4410 }, (_, i) => Math.sin(i / 20));
    const whole = new Downsampler(44_100, 16_000).process(signal);
    const parts = new Downsampler(44_100, 16_000);
    const pieces: number[] = [];
    for (let i = 0; i < signal.length; i += 128) pieces.push(...parts.process(signal.subarray(i, i + 128)));
    // Em blocos pode sobrar uma amostra a menos no fim, mas o conteúdo é o mesmo.
    expect(pieces.length).toBeGreaterThanOrEqual(whole.length - 1);
    expect(pieces.length).toBeLessThanOrEqual(whole.length);
    pieces.slice(0, whole.length - 1).forEach((value, i) => expect(value).toBeCloseTo(whole[i], 5));
    expect(whole.length).toBeCloseTo(signal.length * 16 / 44.1, -1);
  });

  it("não aumenta a taxa quando o microfone já é de 16 kHz", () => {
    expect(Array.from(new Downsampler(16_000, 16_000).process(Float32Array.from([1, 2, 3])))).toEqual([1, 2, 3]);
  });
});

describe("volume da boca", () => {
  it("calcula o rms e fecha a boca no silêncio", () => {
    expect(rms([])).toBe(0);
    expect(rms([0.5, -0.5, 0.5, -0.5])).toBeCloseTo(0.5);
    expect(mouthFromRms(0)).toBe(0);
    expect(mouthFromRms(0.005)).toBe(0);
  });

  it("cresce com o volume e nunca passa de 1", () => {
    expect(mouthFromRms(0.03)).toBeGreaterThan(0.3);
    expect(mouthFromRms(0.08)).toBeGreaterThan(mouthFromRms(0.03));
    expect(mouthFromRms(1)).toBe(1);
  });
});
