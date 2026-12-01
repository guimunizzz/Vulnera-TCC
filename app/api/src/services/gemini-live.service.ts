/**
 * Gateway da voz: troca a chave do servidor por um token efêmero do Gemini Live, travado no modelo,
 * na voz e nas instruções da Vuvu. A chave nunca vai ao app; consumido pelo AssistantVoiceService.
 * Contrato conferido em ai.google.dev/gemini-api/docs/live-api/ephemeral-tokens (somente v1beta).
 */
import type { AssistantVoiceConfig } from "../config/assistant-voice.config";
import type { AssistantVoiceGateway, AssistantVoiceGatewayInput } from "../models/assistant.model";

const API_HOST = "https://generativelanguage.googleapis.com";
/** Endereço da sessão em tempo real que aceita o token efêmero; o app acrescenta `?access_token=`. */
export const GEMINI_LIVE_SOCKET_URL = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained";
/** O token só serve para abrir a chamada logo depois de pedido. */
const START_WINDOW_MS = 60_000;

export class GeminiLiveService implements AssistantVoiceGateway {
  constructor(private readonly config: AssistantVoiceConfig, private readonly fetcher: typeof fetch = fetch, private readonly now: () => number = Date.now) {}

  async createToken(input: AssistantVoiceGatewayInput): Promise<string | null> {
    if (!this.config.apiKey) return null;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), this.config.timeoutMs);
    try {
      const startedAt = this.now();
      const lifetime = {
        uses: 1,
        expireTime: new Date(startedAt + input.maxSeconds * 1000 + START_WINDOW_MS).toISOString(),
        newSessionExpireTime: new Date(startedAt + START_WINDOW_MS).toISOString(),
      };
      const model = `models/${input.model}`;
      const generationConfig = { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: input.voice } } } };
      const systemInstruction = { parts: [{ text: input.instruction }] };
      // A documentação e a biblioteca oficial nomeiam o campo de restrições de formas diferentes; o provedor
      // responde "Unknown name" para a que não aceita, então tenta a próxima.
      const shapes: Record<string, unknown>[] = [
        { bidiGenerateContentSetup: { model, generationConfig, systemInstruction } },
        { liveConnectConstraints: { model, config: { responseModalities: ["AUDIO"], speechConfig: generationConfig.speechConfig, systemInstruction } } },
        { bidiGenerateContentSetup: { setup: { model, generationConfig, systemInstruction } } },
      ];
      for (const [index, shape] of shapes.entries()) {
        const response = await this.fetcher(`${API_HOST}/v1beta/auth_tokens`, {
          method: "POST", redirect: "manual", signal: abort.signal,
          headers: { "Content-Type": "application/json", "x-goog-api-key": this.config.apiKey },
          body: JSON.stringify({ ...lifetime, ...shape }),
        });
        if (response.ok) {
          const raw = await response.text();
          if (raw.length > 4_000) return null;
          const name = (JSON.parse(raw) as { name?: unknown }).name;
          return typeof name === "string" && /^auth_tokens\/[A-Za-z0-9_-]{8,512}$/.test(name) ? name : null;
        }
        // Só o status HTTP, o código simbólico e a mensagem curta do erro (ex.: qual campo foi recusado),
        // sem chave, tokens, instruções ou o corpo completo.
        const body = (await response.text().catch(() => "")).slice(0, 4_000);
        const reason = /"status"\s*:\s*"([A-Z_]{3,40})"/.exec(body)?.[1];
        // O valor vem como JSON: aceita aspas escapadas (\") para não cortar o nome do campo recusado.
        const detail = /"(?:message|field|description)"\s*:\s*"((?:[^"\\]|\\.){1,300})"/.exec(body)?.[1]
          ?.replace(/\\"/g, "'").split(this.config.apiKey).join("<chave>").replace(/AIza[\w-]+|AQ\.[\w.-]+|auth_tokens\/[\w-]+/g, "<segredo>");
        console.error(`GeminiLiveService.createToken[${Object.keys(shape).join("+")}]: HTTP_${response.status}${reason ? `_${reason}` : ""}${detail ? ` - ${detail}` : ""}`);
        // Só um campo desconhecido justifica tentar outro formato; qualquer outro erro (chave, cota, modelo) para aqui.
        if (response.status !== 400 || !/Unknown name/.test(body) || index === shapes.length - 1) return null;
      }
      return null;
    } catch {
      // Chave, instruções e resposta de erro do provedor não entram em log.
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
}
