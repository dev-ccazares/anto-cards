import { afterEach, describe, expect, it } from 'vitest'
import {
  ROOM_PEER_NAMESPACE,
  clearRoomParam,
  generateToken,
  generateUuid,
  isValidRoomCode,
  normalizeRoomCode,
  parseRoomCodeInput,
  randomRoomCode,
  readRoomParam,
  roomPeerId,
  roomUrl,
  setRoomParam,
} from './ids'

const originalLocation = { ...window.location }

function installHistory() {
  const history = {
    replaceState: (_data: unknown, _title: string, nextUrl: string) => {
      const url = new URL(nextUrl, window.location.href)
      window.location.href = url.toString()
      window.location.pathname = url.pathname
      window.location.search = url.search
      window.location.hash = url.hash
    },
  }
  Object.assign(window.location, originalLocation)
  Object.defineProperty(window, 'history', { configurable: true, value: history })
}

afterEach(() => {
  Object.assign(window.location, originalLocation)
})

describe('room codes', () => {
  it('generates six unambiguous characters from the room alphabet', () => {
    for (let index = 0; index < 50; index += 1) {
      const code = randomRoomCode()
      expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/)
      expect(code).not.toMatch(/[01IO]/)
      expect(isValidRoomCode(code)).toBe(true)
    }
    expect(randomRoomCode(4)).toHaveLength(4)
  })

  it('normalizes pasted or lowercase codes and rejects invalid ones', () => {
    expect(normalizeRoomCode(' a7k-2m 9!zzz')).toBe('A7K2M9')
    expect(normalizeRoomCode('abcdefghij')).toBe('ABCDEF')
    expect(isValidRoomCode('A7K2M9')).toBe(true)
    expect(isValidRoomCode('A7K2M9X')).toBe(false)
    expect(isValidRoomCode('A7K2M0')).toBe(false)
    expect(isValidRoomCode('A7K2MI')).toBe(false)
    expect(isValidRoomCode('')).toBe(false)
  })

  it('builds peer IDs in the anto-cards namespace', () => {
    expect(ROOM_PEER_NAMESPACE).toBe('anto-cards-v1-')
    expect(roomPeerId('A7K2M9')).toBe('anto-cards-v1-A7K2M9')
  })

  it('parses plain codes, separated codes and invite links', () => {
    expect(parseRoomCodeInput('a7k2m9')).toBe('A7K2M9')
    expect(parseRoomCodeInput('  A7K-2M9 ')).toBe('A7K2M9')
    expect(parseRoomCodeInput('https://antocards.example/?room=a7k2m9')).toBe('A7K2M9')
    expect(parseRoomCodeInput('https://antocards.example/?room=A7K2M9&utm_source=share')).toBe(
      'A7K2M9',
    )
    expect(parseRoomCodeInput('https://antocards.example/?room=bad')).toBeNull()
    expect(parseRoomCodeInput('https://antocards.example/')).toBeNull()
    expect(parseRoomCodeInput('')).toBeNull()
    expect(parseRoomCodeInput('short')).toBeNull()
    expect(parseRoomCodeInput('A7K2M0')).toBeNull()
  })
})

describe('room URL helpers', () => {
  it('builds an invite URL from the current page without old params or hash', () => {
    installHistory()
    window.location.href = 'https://antocards.example/jugar/?foo=1#top'
    expect(roomUrl('A7K2M9')).toBe('https://antocards.example/jugar/?room=A7K2M9')
  })

  it('writes, reads and clears the ?room= parameter', () => {
    installHistory()
    window.location.href = 'https://antocards.example/Jugar?foo=1#tablero'
    expect(readRoomParam()).toBeNull()

    setRoomParam('A7K2M9')
    expect(window.location.search).toBe('?foo=1&room=A7K2M9')
    expect(window.location.hash).toBe('#tablero')
    expect(readRoomParam()).toBe('A7K2M9')

    clearRoomParam()
    expect(window.location.search).toBe('?foo=1')
    expect(window.location.hash).toBe('#tablero')
    expect(readRoomParam()).toBeNull()

    // Clearing again is harmless.
    clearRoomParam()
    expect(window.location.search).toBe('?foo=1')
  })

  it('ignores invalid or missing room params', () => {
    expect(readRoomParam()).toBeNull()
    installHistory()
    window.location.href = 'https://antocards.example/?room=???'
    expect(readRoomParam()).toBeNull()
    window.location.href = 'https://antocards.example/?room='
    expect(readRoomParam()).toBeNull()
  })
})

describe('identifiers', () => {
  it('creates UUIDs and hex tokens', () => {
    const first = generateUuid()
    const second = generateUuid()
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(second).not.toBe(first)
    expect(generateToken(16)).toMatch(/^[0-9a-f]{32}$/)
    expect(generateToken()).toMatch(/^[0-9a-f]{64}$/)
  })
})
