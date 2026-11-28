/**
 * Sino do cabeçalho: abre a central de notificações e mostra quantas estão sem leitura.
 * Consumido pelo cabeçalho das telas principais.
 */
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useUnreadCount } from "../hooks/use-notifications";
import { haptics } from "../lib/haptics";
import { badgeLabel } from "../lib/notifications";
import { FONT_FAMILY, TOUCH_TARGET } from "../theme/tokens";
import { useAppTheme } from "../theme/use-app-theme";
import { SoftPressable } from "./workspace-motion";

export function NotificationBell() {
  const router = useRouter();
  const { workspace } = useAppTheme();
  const unread = useUnreadCount();
  const label = badgeLabel(unread);
  return <SoftPressable accessibilityRole="button" testID="notification-bell"
    accessibilityLabel={unread > 0 ? `Notificações, ${unread} sem leitura` : "Notificações"}
    onPress={() => { haptics.tap(); router.push("/(tabs)/notifications"); }}
    style={[styles.button, { backgroundColor: workspace.neutralTint, borderColor: workspace.line }]}>
    <Ionicons name={unread > 0 ? "notifications" : "notifications-outline"} size={21} color={workspace.text} />
    {label && <View style={[styles.badge, { backgroundColor: workspace.dangerInk }]}><Text style={[styles.badgeText, { color: workspace.background }]}>{label}</Text></View>}
  </SoftPressable>;
}

const styles = StyleSheet.create({
  button: { width: TOUCH_TARGET, height: TOUCH_TARGET, alignItems: "center", justifyContent: "center", borderRadius: 14, borderWidth: 1 },
  badge: { position: "absolute", top: 4, right: 4, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
  badgeText: { fontFamily: FONT_FAMILY.bold, fontSize: 11, lineHeight: 14 },
});
