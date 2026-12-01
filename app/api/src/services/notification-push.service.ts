/**
 * notification-push.service.ts
 *
 * Entrega de um aviso por push aos usuários que registraram o app mobile.
 * Best-effort por design: NUNCA lança; quem chama já gravou a notificação na central e o push é só o aviso.
 * Consumido pela Threat Intel (CVE/KEV) e pela criação de finding CRÍTICO.
 */
import type { UserRepository } from "../repositories/user.repository";
import { sendPushToUsers } from "../utils/push.util";

export type PushSender = typeof sendPushToUsers;

export interface AvisoPush {
  category: string;
  title: string;
  message: string;
  /** Caminho da Web; o app mobile decide a tela pela categoria e pelos ids em `extra`. */
  link: string | null;
  extra?: Record<string, string>;
}

/** O corpo do push é uma linha curta; o texto completo fica na central. */
const LIMITE_CORPO = 180;

export class NotificationPushService {
  constructor(
    private readonly users: Pick<UserRepository, "findPushTokens">,
    private readonly send: PushSender = sendPushToUsers,
  ) {}

  async enviar(userIds: string[], aviso: AvisoPush): Promise<void> {
    try {
      const com = await this.users.findPushTokens(userIds);
      if (com.length === 0) return;
      const corpo = aviso.message.length > LIMITE_CORPO ? `${aviso.message.slice(0, LIMITE_CORPO - 1)}…` : aviso.message;
      await this.send(
        com.map((u) => ({ userId: u.id, expoPushToken: u.expoPushToken! })),
        aviso.title,
        corpo,
        { category: aviso.category, link: aviso.link, ...aviso.extra },
      );
    } catch (error) {
      console.error("NotificationPushService.enviar: falha ao disparar push", error);
    }
  }
}
