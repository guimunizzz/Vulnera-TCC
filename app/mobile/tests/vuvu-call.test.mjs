/** Valida a leitura das mensagens da página da Vuvu e os textos da chamada de voz, sem rede nem dados pessoais. */
import test from "node:test";
import assert from "node:assert/strict";
import { formatCallTime, isCallConnected, isVoiceSession, parseVuvuMessage, voiceErrorMessage, voiceRequestErrorMessage, voiceStatusLabel } from "../src/lib/vuvu-call.ts";

const message = (value) => JSON.stringify({ source: "vuvu", ...value });

test("lê somente mensagens conhecidas da página da Vuvu", () => {
  assert.deepEqual(parseVuvuMessage(message({ type: "ready" })), { type: "ready" });
  assert.deepEqual(parseVuvuMessage(message({ type: "fail" })), { type: "fail" });
  assert.deepEqual(parseVuvuMessage(message({ type: "voice", detail: "speaking" })), { type: "voice", state: "speaking" });
  assert.deepEqual(parseVuvuMessage(message({ type: "voice-error", detail: "mic-denied" })), { type: "voice-error", code: "mic-denied" });
  assert.deepEqual(parseVuvuMessage(message({ type: "voice-step", detail: "audio-tap" })), { type: "voice-step", step: "audio-tap" });
  assert.equal(parseVuvuMessage(message({ type: "voice-step" })), null);
});

test("ignora mensagens de outra origem, estados inventados e lixo", () => {
  assert.equal(parseVuvuMessage(JSON.stringify({ type: "ready" })), null);
  assert.equal(parseVuvuMessage(JSON.stringify({ source: "outro", type: "ready" })), null);
  assert.equal(parseVuvuMessage(message({ type: "voice", detail: "hackeado" })), null);
  assert.equal(parseVuvuMessage(message({ type: "voice" })), null);
  assert.equal(parseVuvuMessage(message({ type: "navigate", detail: "https://x" })), null);
  assert.equal(parseVuvuMessage("não é json"), null);
  assert.equal(parseVuvuMessage(undefined), null);
  assert.equal(parseVuvuMessage("x".repeat(600)), null);
});

test("só aceita sessões de voz completas", () => {
  assert.equal(isVoiceSession({ token: "auth_tokens/x", url: "wss://h/ws", setup: {}, maxSeconds: 300 }), true);
  for (const bad of [null, "x", {}, { token: "a", url: "b", setup: null, maxSeconds: 1 }, { token: "a", url: "b", setup: {}, maxSeconds: "300" }, { token: 1, url: "b", setup: {}, maxSeconds: 1 }]) {
    assert.equal(isVoiceSession(bad), false);
  }
});

test("textos claros para cada estado e erro, sem vazar detalhes técnicos", () => {
  assert.equal(voiceStatusLabel("idle"), "");
  assert.equal(voiceStatusLabel("error"), "");
  for (const state of ["requesting", "connecting", "unlock", "listening", "thinking", "speaking", "ending"]) assert.ok(voiceStatusLabel(state).length > 3);
  for (const code of ["mic-denied", "stuck", "audio-locked", "unsupported", "connection", "timeout", "invalid-session", "qualquer"]) {
    const text = voiceErrorMessage(code);
    assert.ok(text.length > 10);
    assert.doesNotMatch(text, /token|socket|gemini|auth_tokens|https?:/i);
  }
  assert.match(voiceRequestErrorMessage(429), /Limite/);
  assert.match(voiceRequestErrorMessage(503), /texto/);
  assert.match(voiceRequestErrorMessage(403), /perfil/);
  assert.match(voiceRequestErrorMessage(undefined), /Tente novamente/);
});

test("cronômetro e estados de chamada atendida", () => {
  assert.equal(formatCallTime(0), "00:00");
  assert.equal(formatCallTime(65.9), "01:05");
  assert.equal(formatCallTime(3725), "1:02:05");
  assert.equal(formatCallTime(-3), "00:00");
  assert.equal(formatCallTime(Number.NaN), "00:00");
  for (const state of ["listening", "thinking", "speaking"]) assert.equal(isCallConnected(state), true);
  for (const state of ["idle", "requesting", "connecting", "unlock", "ending", "error"]) assert.equal(isCallConnected(state), false);
});
