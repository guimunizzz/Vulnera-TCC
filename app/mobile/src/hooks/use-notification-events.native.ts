/**
 * Mantém o sino atualizado quando um push chega com o app aberto e leva o toque no push à tela certa,
 * inclusive quando o app estava fechado. Sem destino no app, abre a central.
 * Consumido pelo layout das abas autenticadas.
 */
import { useEffect } from "react";
import { useRouter } from "expo-router";
import * as Notifications from "expo-notifications";
import { useQueryClient } from "@tanstack/react-query";
import { notificationTarget } from "../lib/notifications";

/** Lê só categoria, link e id do `data` do push, nunca texto livre. */
function targetOfPush(data: Record<string, unknown> | undefined) {
  return notificationTarget({ category: data?.category, link: data?.link, vulnerabilityId: data?.vulnerabilityId });
}

export function useNotificationEvents(enabled: boolean): void {
  const router = useRouter();
  const client = useQueryClient();
  const last = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!enabled) return;
    const received = Notifications.addNotificationReceivedListener(() => { void client.invalidateQueries({ queryKey: ["notifications"] }); });
    return () => received.remove();
  }, [enabled, client]);

  const handledId = last?.notification.request.identifier;
  useEffect(() => {
    if (!enabled || !last || last.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    void client.invalidateQueries({ queryKey: ["notifications"] });
    const target = targetOfPush(last.notification.request.content.data as Record<string, unknown> | undefined);
    if (target) router.push(target); else router.push("/(tabs)/notifications");
    // Cada toque é tratado uma vez, pelo identificador da notificação.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, handledId]);
}
