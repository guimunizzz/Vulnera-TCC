/**
 * email-digest.repository.ts
 *
 * Persistência do resumo por e-mail (TI-FUT-02 + FILA-FUT-02): a preferência
 * opt-in de cada usuário (`User.emailDigestEnabled`) e o endereço de quem ativou.
 * Fica fora do UserRepository de propósito: é uma preferência de notificação,
 * não um dado de cadastro.
 */

import type { PrismaClient } from "@prisma/client";

export interface DestinatarioDoResumo {
  id: string;
  email: string;
  name: string;
}

export class EmailDigestRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async preferencia(userId: string): Promise<boolean | null> {
    const linha = await this.prisma.user.findUnique({ where: { id: userId }, select: { emailDigestEnabled: true } });
    return linha ? linha.emailDigestEnabled : null;
  }

  async definir(userId: string, ativo: boolean): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { emailDigestEnabled: ativo } });
  }

  /** Restringe o envio aos usuários ativos que consentiram, inclusive se o lote já estava em processamento. */
  async destinatarios(userIds: string[]): Promise<DestinatarioDoResumo[]> {
    if (userIds.length === 0) return [];
    return this.prisma.user.findMany({
      where: { id: { in: userIds }, emailDigestEnabled: true, deactivatedAt: null },
      select: { id: true, email: true, name: true },
    });
  }
}
