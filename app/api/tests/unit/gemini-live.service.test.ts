/**
 * Prova o pedido de token efêmero ao Gemini Live: host fixo, chave só em cabeçalho, token travado na
 * configuração da Vuvu e nenhuma resposta inesperada aceita. Usa fetch injetado, sem rede.
 */
import { GeminiLiveService } from "../../src/services/gemini-live.service";
import type { AssistantVoiceConfig } from "../../src/config/assistant-voice.config";

const CONFIG: AssistantVoiceConfig = { enabled: true, apiKey: "synthetic-test-key", model: "gemini-live-test-fixture", voice: "Leda", maxSeconds: 300, timeoutMs: 10_000 };
const INPUT = { model: "gemini-live-test-fixture", voice: "Leda", instruction: "Você é a Vuvu.", maxSeconds: 300 };
const NOW = Date.parse("2026-11-27T12:00:00.000Z");
const reply = (body: unknown, status = 200) => jest.fn().mockResolvedValue(new Response(typeof body === "string" ? body : JSON.stringify(body), { status }));

describe("GeminiLiveService", () => {
  it("pede um token de uso único travado em modelo, voz e instruções", async () => {
    const fetcher = reply({ name: "auth_tokens/abcDEF123456" });
    const token = await new GeminiLiveService(CONFIG, fetcher as unknown as typeof fetch, () => NOW).createToken(INPUT);
    expect(token).toBe("auth_tokens/abcDEF123456");
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/auth_tokens");
    expect(init.redirect).toBe("manual");
    expect(init.headers["x-goog-api-key"]).toBe("synthetic-test-key");
    expect(String(url)).not.toContain("synthetic-test-key");
    const body = JSON.parse(init.body);
    expect(body.uses).toBe(1);
    expect(body.newSessionExpireTime).toBe("2026-11-27T12:01:00.000Z");
    expect(body.expireTime).toBe("2026-11-27T12:06:00.000Z");
    expect(body.bidiGenerateContentSetup.model).toBe("models/gemini-live-test-fixture");
    expect(body.bidiGenerateContentSetup.generationConfig.responseModalities).toEqual(["AUDIO"]);
    expect(body.bidiGenerateContentSetup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName).toBe("Leda");
    expect(body.bidiGenerateContentSetup.systemInstruction.parts[0].text).toBe("Você é a Vuvu.");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("registra só o status e o código do erro do provedor, sem chave nem corpo", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const fetcher = reply({ error: { code: 400, message: "Request contains an invalid argument. synthetic-test-key", status: "INVALID_ARGUMENT" } }, 400);
    expect(await new GeminiLiveService(CONFIG, fetcher as unknown as typeof fetch).createToken(INPUT)).toBeNull();
    expect(log).toHaveBeenCalledWith("GeminiLiveService.createToken[bidiGenerateContentSetup]: HTTP_400_INVALID_ARGUMENT - Request contains an invalid argument. <chave>");
    expect(JSON.stringify(log.mock.calls)).not.toContain("synthetic-test-key");
    log.mockRestore();
  });

  it("mostra o nome do campo recusado mesmo com aspas escapadas na mensagem", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const body = '{"error":{"code":400,"message":"Invalid JSON payload received. Unknown name \\"campoInventado\\": Cannot find field.","status":"INVALID_ARGUMENT"}}';
    const fetcher = jest.fn().mockImplementation(() => Promise.resolve(new Response(body, { status: 400 })));
    expect(await new GeminiLiveService(CONFIG, fetcher as unknown as typeof fetch).createToken(INPUT)).toBeNull();
    expect(log).toHaveBeenLastCalledWith("GeminiLiveService.createToken[bidiGenerateContentSetup]: HTTP_400_INVALID_ARGUMENT - Invalid JSON payload received. Unknown name 'campoInventado': Cannot find field.");
    log.mockRestore();
  });

  it("tenta o outro nome do campo quando o provedor responde Unknown name", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const unknown = () => new Response('{"error":{"code":400,"message":"Invalid JSON payload received. Unknown name \\"bidiGenerateContentSetup\\": Cannot find field.","status":"INVALID_ARGUMENT"}}', { status: 400 });
    const fetcher = jest.fn().mockResolvedValueOnce(unknown()).mockResolvedValueOnce(new Response(JSON.stringify({ name: "auth_tokens/abcDEF123456" }), { status: 200 }));
    expect(await new GeminiLiveService(CONFIG, fetcher as unknown as typeof fetch, () => NOW).createToken(INPUT)).toBe("auth_tokens/abcDEF123456");
    expect(fetcher).toHaveBeenCalledTimes(2);
    const second = JSON.parse(fetcher.mock.calls[1][1].body);
    expect(second.bidiGenerateContentSetup).toBeUndefined();
    expect(second.liveConnectConstraints.model).toBe("models/gemini-live-test-fixture");
    expect(second.uses).toBe(1);
    log.mockRestore();
  });

  it.each([[403, '{"error":{"status":"PERMISSION_DENIED"}}'], [400, '{"error":{"status":"INVALID_ARGUMENT","message":"Model not found"}}'], [429, "{}"]])("não troca de formato nem repete o pedido no erro %i que não é de campo desconhecido", async (status, body) => {
    const log = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const fetcher = jest.fn().mockResolvedValue(new Response(body, { status }));
    expect(await new GeminiLiveService(CONFIG, fetcher as unknown as typeof fetch).createToken(INPUT)).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });

  it("não chama o provedor sem chave", async () => {
    const fetcher = reply({ name: "auth_tokens/abcDEF123456" });
    expect(await new GeminiLiveService({ ...CONFIG, apiKey: "" }, fetcher as unknown as typeof fetch).createToken(INPUT)).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each([
    ["status de erro", reply({ error: { message: "nope" } }, 403)],
    ["JSON inválido", reply("não é json")],
    ["sem nome", reply({})],
    ["nome fora do formato", reply({ name: "../v1beta/auth_tokens/x y" })],
    ["resposta enorme", reply({ name: "auth_tokens/abcDEF123456", extra: "x".repeat(5_000) })],
    ["falha de rede", jest.fn().mockRejectedValue(new Error("offline"))],
  ])("devolve null em %s", async (_name, fetcher) => {
    expect(await new GeminiLiveService(CONFIG, fetcher as unknown as typeof fetch).createToken(INPUT)).toBeNull();
  });
});
