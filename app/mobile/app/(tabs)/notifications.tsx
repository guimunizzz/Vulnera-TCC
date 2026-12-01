/**
 * Central de notificações do cliente: alertas de finding crítico e de CVE/KEV com não lidas,
 * marcar como lida e abrir a tela do alerta. Consome /notifications, a mesma central da Web.
 */
import { useEffect } from "react";
import { Text, View, StyleSheet } from "react-native";
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useApiError } from "../../src/hooks/use-api-error";
import { useNotificationActions, useNotificationList } from "../../src/hooks/use-notifications";
import { isUrgentNotification, notificationIcon, notificationTarget, timeAgo } from "../../src/lib/notifications";
import type { AppNotification } from "../../src/api/notifications.api";
import { ActionButton, DataState, PageHeader, Surface, WorkspaceScreen } from "../../src/components/workspace-ui";
import { useAppTheme } from "../../src/theme/use-app-theme";
import { RADIUS } from "../../src/theme/tokens";
import { SoftPresence, SoftSwap } from "../../src/components/soft-presence";
import { MotionReveal, SELECTION_MOTION, useWorkspaceReducedMotion } from "../../src/components/workspace-motion";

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
      <SoftSwap swapKey={unread} dip={0.5}><Text style={ui.body}>{unread > 0 ? `${unread} sem leitura.` : "Você está em dia."}</Text></SoftSwap>
    </View>
    {unread > 0 && <SoftPresence><ActionButton label="Marcar todas como lidas" icon="checkmark-done-outline" disabled={markAllRead.isPending} onPress={() => markAllRead.mutate()} /></SoftPresence>}
    {list.isPending ? <DataState loading title="Carregando notificações" />
      : list.isError ? <DataState error title="Notificações indisponíveis" message={errorMessage(list.error)} onRetry={() => { void list.refetch(); }} />
      : items.length === 0 ? <DataState title="Nenhuma notificação" message="Alertas de findings críticos e de CVEs que afetam sua empresa aparecem aqui." />
      : items.map((item, index) => {
        const urgent = isUrgentNotification(item.category);
        const hasTarget = notificationTarget({ category: item.category, link: item.link }) !== null;
        return <MotionReveal key={item.id} animate={index < 8} delay={Math.min(index, 5) * 40} distance={10}><Surface onPress={() => open(item)}
          accessibilityLabel={`${item.isRead ? "" : "Não lida. "}${item.title}. ${item.message}`}>
          <UnreadWash unread={!item.isRead} />
          <View style={styles.row}>
            <View style={[styles.icon, { backgroundColor: urgent ? workspace.dangerActionBg : workspace.neutralTint }]}>
              <Ionicons name={notificationIcon(item.category)} size={20} color={urgent ? workspace.dangerInk : workspace.secondary} />
            </View>
            <View style={ui.grow}>
              <View style={styles.titleRow}>
                <Text style={[ui.heading, { fontSize: 15, flex: 1 }]} numberOfLines={2}>{item.title}</Text>
                {!item.isRead && <SoftPresence layout={false} style={styles.dotSlot}><View style={[styles.dot, { backgroundColor: workspace.lavender }]} /></SoftPresence>}
              </View>
              <Text style={ui.body} numberOfLines={4}>{item.message}</Text>
              <Text style={ui.muted}>{timeAgo(item.createdAt)}{hasTarget ? " · toque para abrir" : ""}</Text>
            </View>
          </View>
        </Surface></MotionReveal>;
      })}
  </WorkspaceScreen>;
}

/** Destaque de não lida: dissolve ao ler, em vez de trocar a cor do cartão de uma vez. */
function UnreadWash({ unread }: { unread: boolean }) {
  const { workspace } = useAppTheme();
  const reduced = useWorkspaceReducedMotion();
  const progress = useSharedValue(unread ? 1 : 0);
  useEffect(() => {
    progress.value = reduced ? Number(unread) : withTiming(Number(unread), { ...SELECTION_MOTION, duration: 360 });
    return () => cancelAnimation(progress);
  }, [unread, reduced, progress]);
  const style = useAnimatedStyle(() => ({ opacity: progress.value }));
  return <Animated.View pointerEvents="none" style={[styles.wash, { backgroundColor: workspace.raised }, style]} />;
}

const styles = StyleSheet.create({
  wash: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: RADIUS.container - 1 },
  dotSlot: { marginTop: 6 },
  row: { flexDirection: "row", gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
});
