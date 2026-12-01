/**
 * FACTORY METHOD do Assistente Vulnera (padrão GoF).
 * Esconde a montagem Ajuda/Gateway → Service → Controller e centraliza a
 * configuração opcional. Não há repository porque não existe persistência.
 * Consumidor: somente as rotas; testes podem injetar gateway e configuração.
 */
import { loadAssistantConfig, type AssistantConfig } from "../config/assistant.config";
import { AssistantController } from "../controllers/assistant.controller";
import type { AssistantGateway } from "../models/assistant.model";
import { AssistantHelpService } from "../services/assistant-help.service";
import { AssistantService } from "../services/assistant.service";
import { GeminiService } from "../services/gemini.service";
import { loadAssistantVoiceConfig, type AssistantVoiceConfig } from "../config/assistant-voice.config";
import type { AssistantVoiceGateway } from "../models/assistant.model";
import { AssistantVoiceService } from "../services/assistant-voice.service";
import { GeminiLiveService } from "../services/gemini-live.service";

export function makeAssistantController(options: { config?: AssistantConfig; gateway?: AssistantGateway; voice?: { config?: AssistantVoiceConfig; gateway?: AssistantVoiceGateway } } = {}): AssistantController {
  const config = options.config ?? loadAssistantConfig();
  const gateway = options.gateway ?? new GeminiService(config);
  const help = new AssistantHelpService();
  const voiceConfig = options.voice?.config ?? loadAssistantVoiceConfig();
  const voice = new AssistantVoiceService(help, options.voice?.gateway ?? new GeminiLiveService(voiceConfig), voiceConfig);
  return new AssistantController(new AssistantService(help, gateway, config), voice);
}
