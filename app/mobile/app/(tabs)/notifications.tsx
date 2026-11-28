/**
 * Central de notificações do cliente: alertas de finding crítico e de CVE/KEV com não lidas,
 * marcar como lida e abrir a tela do alerta. Consome /notifications, a mesma central da Web.
 */
import { Text, View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useApiError } from "../../src/hooks/use-api-error";
import { useNotificationActions, useNotificationList } from "../../src/hooks/use-notifications";
import { isUrgentNotification, notificationIcon, notificationTarget, timeAgo } from "../../src/lib/notifications";
import type { AppNotification } from "../../src/api/notifications.api";
import { ActionButton, DataState, PageHeader, Surface, WorkspaceScreen } from "../../src/components/workspace-ui";
import { useAppTheme } from "../../src/theme/use-app-theme";

export default function NotificationsScreen() {
  const { workspace, ui } = useAppTheme();
  const router = useRouter();
  const errorMessage = useApiError();
  const list = useNotificationList();
  const { markRead, markAllRead } = useNotificationActions();
  const items = list.data?.data ?? [];
  const unread = list.data?.naoLidas ?? 0;

  function open(item: AppNotification) {
    if (!item.isRead) markRead.mutate(item.id);
    // O link guarda o caminho da Web; o app só entende a categoria e o id do finding.
    const target = notificationTarget({ category: item.category, link: item.link });
    if (target) router.push(target);
  }

  return <WorkspaceScreen refreshing={list.isRefetching} onRefresh={() => { void list.refetch(); }}>
    <PageHeader back backFallback="/(tabs)/dashboard" label="Notificações" />
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={ui.title}>Notificações</Text>
      <Text style={ui.body}>{unread > 0 ? `${unread} sem leitura.` : "Você está em dia."}</Text>
    </View>
    {unread > 0 && <ActionButton label="Marcar todas como lidas" icon="checkmark-done-outline" disabled={markAllRead.isPending} onPress={() => markAllRead.mutate()} />}
    {list.isPending ? <DataState loading title="Carregando notificações" />
      : list.isError ? <DataState error title="Notificações indisponíveis" message={errorMessage(list.error)} onRetry={() => { void list.refetch(); }} />
      : items.length === 0 ? <DataState title="Nenhuma notificação" message="Alertas de findings críticos e de CVEs que afetam sua empresa aparecem aqui." />
      : items.map((item) => {
        const urgent = isUrgentNotification(item.category);
        const hasTarget = notificationTarget({ category: item.category, link: item.link }) !== null;
        return <Surface key={item.id} strong={!item.isRead} onPress={() => open(item)}
          accessibilityLabel={`${item.isRead ? "" : "Não lida. "}${item.title}. ${item.message}`}>
          <View style={styles.row}>
            <View style={[styles.icon, { backgroundColor: urgent ? workspace.dangerActionBg : workspace.neutralTint }]}>
              <Ionicons name={notificationIcon(item.category)} size={20} color={urgent ? workspace.dangerInk : workspace.secondary} />
            </View>
            <View style={ui.grow}>
              <View style={styles.titleRow}>
                <Text style={[ui.heading, { fontSize: 15, flex: 1 }]} numberOfLines={2}>{item.title}</Text>
                {!item.isRead && <View style={[styles.dot, { backgroundColor: workspace.lavender }]} />}
              </View>
              <Text style={ui.body} numberOfLines={4}>{item.message}</Text>
              <Text style={ui.muted}>{timeAgo(item.createdAt)}{hasTarget ? " · toque para abrir" : ""}</Text>
            </View>
          </View>
        </Surface>;
      })}
  </WorkspaceScreen>;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  dot: { width: 9, height: 9, borderRadius: 5, marginTop: 6 },
});
