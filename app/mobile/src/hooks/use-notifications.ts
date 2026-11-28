/**
 * Dados da central de notificações do app: contador do sino, lista, marcar como lida e a atualização do cache.
 * Consumido pelo sino, pela tela de notificações e pelo layout das abas.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsApi, type AppNotification } from "../api/notifications.api";
import { useAuthStore } from "../store/auth.store";

const UNREAD = ["notifications", "unread"] as const;
const LIST = ["notifications", "list"] as const;

/** Contador do sino: confere a cada 15 s com o app aberto e sempre que ele volta ao primeiro plano (o push acelera, mas não é o único caminho). */
export function useUnreadCount(): number {
  const accessToken = useAuthStore((state) => state.accessToken);
  const query = useQuery({
    queryKey: UNREAD, queryFn: ({ signal }) => notificationsApi.unreadCount(signal),
    enabled: !!accessToken, refetchInterval: 15_000, staleTime: 0,
  });
  return query.data ?? 0;
}

/** Lista da central: busca ao abrir a tela e a cada 15 s enquanto ela está aberta. */
export function useNotificationList() {
  return useQuery({ queryKey: LIST, queryFn: ({ signal }) => notificationsApi.list(signal), staleTime: 0, refetchInterval: 15_000 });
}

export function useNotificationActions() {
  const client = useQueryClient();
  const refresh = () => { void client.invalidateQueries({ queryKey: ["notifications"] }); };
  const markRead = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: refresh,
  });
  const markAllRead = useMutation({ mutationFn: () => notificationsApi.markAllRead(), onSuccess: refresh });
  return { markRead, markAllRead };
}

export type { AppNotification };
