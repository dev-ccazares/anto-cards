import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_HEARTBEAT_TIMEOUT_MS,
  DEFAULT_PING_INTERVAL_MS,
  Heartbeat,
} from './heartbeat'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Heartbeat', () => {
  it('sends PING every five seconds', () => {
    const onPing = vi.fn()
    const onTimeout = vi.fn()
    const heartbeat = new Heartbeat({ onPing, onTimeout })
    heartbeat.start()

    vi.advanceTimersByTime(DEFAULT_PING_INTERVAL_MS - 1)
    expect(onPing).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(onPing).toHaveBeenCalledTimes(1)

    heartbeat.touch()
    vi.advanceTimersByTime(DEFAULT_PING_INTERVAL_MS)
    expect(onPing).toHaveBeenCalledTimes(2)

    heartbeat.touch()
    vi.advanceTimersByTime(DEFAULT_PING_INTERVAL_MS)
    expect(onPing).toHaveBeenCalledTimes(3)
    expect(onTimeout).not.toHaveBeenCalled()
    heartbeat.stop()
  })

  it('times out after fifteen silent seconds', () => {
    const onPing = vi.fn()
    const onTimeout = vi.fn()
    const heartbeat = new Heartbeat({ onPing, onTimeout })
    heartbeat.start()

    vi.advanceTimersByTime(DEFAULT_HEARTBEAT_TIMEOUT_MS - 1)
    expect(onTimeout).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(onTimeout).toHaveBeenCalledTimes(1)
    expect(heartbeat.isRunning()).toBe(false)
  })

  it('resets the timeout when a message is received', () => {
    const onTimeout = vi.fn()
    const heartbeat = new Heartbeat({ onPing: vi.fn(), onTimeout })
    heartbeat.start()

    vi.advanceTimersByTime(10_000)
    heartbeat.touch()
    vi.advanceTimersByTime(10_000)
    expect(onTimeout).not.toHaveBeenCalled()

    vi.advanceTimersByTime(5_000)
    expect(onTimeout).toHaveBeenCalledTimes(1)
  })

  it('keeps a single timer when start is called twice', () => {
    const onPing = vi.fn()
    const heartbeat = new Heartbeat({ onPing, onTimeout: vi.fn() })
    heartbeat.start()
    heartbeat.start()

    vi.advanceTimersByTime(DEFAULT_PING_INTERVAL_MS)
    expect(onPing).toHaveBeenCalledTimes(1)
    heartbeat.stop()
    heartbeat.stop()
  })

  it('does not call onPing or onTimeout after stop', () => {
    const onPing = vi.fn()
    const onTimeout = vi.fn()
    const heartbeat = new Heartbeat({ onPing, onTimeout })
    heartbeat.start()
    heartbeat.stop()

    vi.advanceTimersByTime(30_000)
    expect(onPing).not.toHaveBeenCalled()
    expect(onTimeout).not.toHaveBeenCalled()
  })
})
