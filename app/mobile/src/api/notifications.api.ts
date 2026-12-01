import { apiClient } from "./client";

export interface AppNotification {
  id: string;
  category: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export const notificationsApi = {
  registerPush: (expoPushToken: string) =>
    apiClient.post<void>("/notifications/register-push", { expoPushToken }).then((res) => res.data),
  list: (signal?: AbortSignal) =>
    apiClient.get<{ data: AppNotification[]; naoLidas: number }>("/notifications", { signal, params: { limit: 50 } }).then((res) => res.data),
  unreadCount: (signal?: AbortSignal) =>
    apiClient.get<{ naoLidas: number }>("/notifications/unread-count", { signal }).then((res) => res.data.naoLidas),
  markRead: (id: string) => apiClient.post<void>(`/notifications/${encodeURIComponent(id)}/read`).then((res) => res.data),
  markAllRead: () => apiClient.post<{ marcadas: number }>("/notifications/read-all").then((res) => res.data),
};
