/**
 * Regras puras da central de notificações do app: para onde cada aviso leva, qual ícone mostra,
 * como o tempo e o contador aparecem. Sem rede nem React; consumido pela tela, pelo sino e pelo toque no push.
 */

export type NotificationCategory = "FINDING_CRITICO" | "THREAT_KEV" | "THREAT_MATCH" | "THREAT_DIGEST";

/** Rotas do app para onde um aviso pode levar. */
export type NotificationTarget =
  | { pathname: "/(tabs)/home/finding/[id]"; params: { id: string } }
  | { pathname: "/(tabs)/security"; params: { section: "intel" } };

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const FINDING_LINK = /^\/findings\/([A-Za-z0-9_-]{1,64})$/;

/** Aceita só ids simples: o dado vem do servidor, mas a rota nunca é montada com texto livre. */
function safeId(value: unknown): string | null {
  return typeof value === "string" && ID.test(value) ? value : null;
}

/**
 * Decide a tela do aviso pela categoria e pelos ids que o servidor enviou (central ou `data` do push).
 * Devolve null quando não há destino no app (a pessoa fica na central).
 */
export function notificationTarget(input: { category?: unknown; link?: unknown; vulnerabilityId?: unknown }): NotificationTarget | null {
  const category = typeof input.category === "string" ? input.category : "";
  if (category.startsWith("THREAT_")) return { pathname: "/(tabs)/security", params: { section: "intel" } };
  if (category === "FINDING_CRITICO") {
    const fromLink = typeof input.link === "string" ? FINDING_LINK.exec(input.link)?.[1] : undefined;
    const id = safeId(input.vulnerabilityId) ?? safeId(fromLink);
    return id ? { pathname: "/(tabs)/home/finding/[id]", params: { id } } : null;
  }
  return null;
}

export type NotificationIcon = "alert-circle" | "flame" | "shield-half-outline" | "layers-outline" | "notifications-outline";

export function notificationIcon(category: string): NotificationIcon {
  switch (category) {
    case "FINDING_CRITICO": return "alert-circle";
    case "THREAT_KEV": return "flame";
    case "THREAT_MATCH": return "shield-half-outline";
    case "THREAT_DIGEST": return "layers-outline";
    default: return "notifications-outline";
  }
}

/** Avisos que pedem ação imediata ganham a cor de alerta. */
export function isUrgentNotification(category: string): boolean {
  return category === "FINDING_CRITICO" || category === "THREAT_KEV";
}

/** Contador do sino: nada quando zero, "9+" a partir de dez. */
export function badgeLabel(count: number): string | null {
  if (!Number.isFinite(count) || count <= 0) return null;
  return count > 9 ? "9+" : String(Math.floor(count));
}

/** "agora", "há 5 min", "há 3 h", "ontem" ou a data; sem inventar tempo para datas inválidas. */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "";
  const seconds = Math.max(0, Math.floor((now.getTime() - time) / 1000));
  if (seconds < 60) return "agora";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "ontem";
  if (days < 7) return `há ${days} dias`;
  return new Date(time).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}
