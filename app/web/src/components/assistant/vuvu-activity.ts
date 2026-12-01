/**
 * Traduz a atividade do assistente no estado do esqueleto da Vuvu e por quanto tempo cada reação dura.
 * Mantém os tempos fora do componente; consumido pelo renderizador, pelo assistente e pelos testes.
 */
import type { VuvuRigState } from "./vuvu-rig";

export type VuvuActivity = "idle" | "greeting" | "playful" | "moving" | "dragging" | "six-seven" | "thinking" | "waiting" | "answered" | "listening" | "speaking" | "error";

export const VUVU_SIX_SEVEN = { durationMs: 2880 } as const;

/**
 * `once`: a reação toca uma vez e volta ao repouso. Os tempos preservam os do atlas anterior
 * para não mudar o ritmo das interações do assistente.
 */
const ACTIVITIES: Record<VuvuActivity, { state: VuvuRigState; durationMs?: number; holds?: boolean }> = {
  idle: { state: "rest" },
  greeting: { state: "waving", durationMs: 1400 },
  playful: { state: "jumping", durationMs: 1400 },
  moving: { state: "walk-right" },
  dragging: { state: "waiting" },
  "six-seven": { state: "six-seven", durationMs: VUVU_SIX_SEVEN.durationMs },
  thinking: { state: "thinking" },
  // Chamada de voz: ficam até a atividade mudar, como o erro.
  listening: { state: "listening", holds: true },
  speaking: { state: "speaking", holds: true },
  waiting: { state: "waiting", durationMs: 1800 },
  answered: { state: "review", durationMs: 1260 },
  // O erro permanece na expressão triste até a atividade mudar, como antes.
  error: { state: "failed", holds: true },
};

export function vuvuRigState(activity: VuvuActivity, elapsedMs: number, movingLeft = false): VuvuRigState {
  const entry = ACTIVITIES[activity];
  if (activity === "moving") return movingLeft ? "walk-left" : "walk-right";
  if (entry.durationMs !== undefined && elapsedMs >= entry.durationMs) return "rest";
  return entry.state;
}

/** O olhar só acompanha o cursor no repouso ou depois que uma reação curta terminou. */
export function vuvuCanLook(activity: VuvuActivity, elapsedMs: number): boolean {
  if (activity === "idle") return true;
  const entry = ACTIVITIES[activity];
  return activity !== "six-seven" && !entry.holds && entry.durationMs !== undefined && elapsedMs >= entry.durationMs;
}
