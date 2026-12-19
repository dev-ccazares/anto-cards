export interface HeartbeatOptions {
  /** How often a PING is sent. */
  pingIntervalMs?: number
  /** How long a connection may stay silent before it is considered stale. */
  timeoutMs?: number
  /** Internal check resolution. One timer only per connection. */
  tickMs?: number
  onPing: () => void
  onTimeout: () => void
  now?: () => number
}

export const DEFAULT_PING_INTERVAL_MS = 5_000
export const DEFAULT_HEARTBEAT_TIMEOUT_MS = 15_000

/**
 * One heartbeat timer per connection. It tracks the timestamp of the last
 * received valid message, sends periodic PINGs and reports stale connections.
 */
export class Heartbeat {
  private readonly pingIntervalMs: number
  private readonly timeoutMs: number
  private readonly tickMs: number
  private readonly onPing: () => void
  private readonly onTimeout: () => void
  private readonly now: () => number

  private timer: ReturnType<typeof setInterval> | null = null
  private lastSeenAt = 0
  private lastPingAt = 0

  constructor(options: HeartbeatOptions) {
    this.pingIntervalMs = options.pingIntervalMs ?? DEFAULT_PING_INTERVAL_MS
    this.timeoutMs = options.timeoutMs ?? DEFAULT_HEARTBEAT_TIMEOUT_MS
    this.tickMs = options.tickMs ?? 1_000
    this.onPing = options.onPing
    this.onTimeout = options.onTimeout
    this.now = options.now ?? (() => Date.now())
  }

  start(): void {
    if (this.timer) return
    const now = this.now()
    this.lastSeenAt = now
    this.lastPingAt = now
    this.timer = setInterval(() => this.tick(), this.tickMs)
  }

  /** Called for every valid message received on the connection. */
  touch(): void {
    this.lastSeenAt = this.now()
  }

  stop(): void {
    if (!this.timer) return
    clearInterval(this.timer)
    this.timer = null
  }

  isRunning(): boolean {
    return this.timer !== null
  }

  getLastSeenAt(): number {
    return this.lastSeenAt
  }

  private tick(): void {
    const now = this.now()
    if (now - this.lastSeenAt >= this.timeoutMs) {
      this.stop()
      this.onTimeout()
      return
    }
    if (now - this.lastPingAt >= this.pingIntervalMs) {
      this.lastPingAt = now
      this.onPing()
    }
  }
}
