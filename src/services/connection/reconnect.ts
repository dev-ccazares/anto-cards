export const RECONNECT_DELAYS_MS = [2_000, 4_000, 8_000, 15_000, 30_000] as const
export const MAX_RECONNECT_DELAY_MS = 30_000
export const JITTER_RATIO = 0.2

/**
 * Progressive backoff with jitter so several clients do not reconnect at the
 * same instant. The final delay never exceeds 30 seconds.
 */
export function reconnectDelay(attempt: number, random: () => number = Math.random): number {
  const index = Math.max(0, Math.min(RECONNECT_DELAYS_MS.length - 1, attempt - 1))
  const base = RECONNECT_DELAYS_MS[index] ?? MAX_RECONNECT_DELAY_MS
  const jitter = base * JITTER_RATIO * (random() * 2 - 1)
  return Math.max(500, Math.min(MAX_RECONNECT_DELAY_MS, Math.round(base + jitter)))
}
