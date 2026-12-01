/**
 * Eventos de push no app: na web não há push, então este hook não faz nada.
 * A versão do celular está em use-notification-events.native.ts.
 */
export function useNotificationEvents(enabled: boolean): void {
  void enabled;
}
