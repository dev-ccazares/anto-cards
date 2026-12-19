import { describe, expect, it } from 'vitest'
import {
  MAX_RECONNECT_DELAY_MS,
  RECONNECT_DELAYS_MS,
  reconnectDelay,
} from './reconnect'

describe('reconnectDelay', () => {
  it('follows the 2, 4, 8, 15, 30 second progression without jitter', () => {
    const noJitter = () => 0.5
    expect(reconnectDelay(1, noJitter)).toBe(RECONNECT_DELAYS_MS[0])
    expect(reconnectDelay(2, noJitter)).toBe(RECONNECT_DELAYS_MS[1])
    expect(reconnectDelay(3, noJitter)).toBe(RECONNECT_DELAYS_MS[2])
    expect(reconnectDelay(4, noJitter)).toBe(RECONNECT_DELAYS_MS[3])
    expect(reconnectDelay(5, noJitter)).toBe(RECONNECT_DELAYS_MS[4])
    expect(reconnectDelay(99, noJitter)).toBe(RECONNECT_DELAYS_MS[4])
  })

  it('applies at most twenty percent jitter and clamps to 30 seconds', () => {
    expect(reconnectDelay(1, () => 0)).toBe(1_600)
    expect(reconnectDelay(1, () => 1)).toBe(2_400)
    expect(reconnectDelay(5, () => 1)).toBe(MAX_RECONNECT_DELAY_MS)
    expect(reconnectDelay(5, () => 0)).toBe(24_000)
  })

  it('never returns less than half a second', () => {
    expect(reconnectDelay(0, () => 0)).toBeGreaterThanOrEqual(500)
    expect(reconnectDelay(-5, () => 0)).toBeGreaterThanOrEqual(500)
  })

  it('keeps jittered delays inside the expected bounds', () => {
    for (let attempt = 1; attempt <= 10; attempt += 1) {
      for (let sample = 0; sample < 20; sample += 1) {
        const delay = reconnectDelay(attempt)
        expect(delay).toBeGreaterThanOrEqual(500)
        expect(delay).toBeLessThanOrEqual(MAX_RECONNECT_DELAY_MS)
      }
    }
  })
})
