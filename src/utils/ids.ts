const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const ROOM_CODE_LENGTH = 6
export const ROOM_PEER_NAMESPACE = 'anto-cards-v1-'

export function randomRoomCode(length = ROOM_CODE_LENGTH): string {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return Array.from(
    bytes,
    (byte) => ROOM_CODE_ALPHABET[byte % ROOM_CODE_ALPHABET.length],
  ).join('')
}

export function normalizeRoomCode(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, ROOM_CODE_LENGTH)
}

export function isValidRoomCode(value: string): boolean {
  return new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`).test(value)
}

export function roomPeerId(roomId: string): string {
  return `${ROOM_PEER_NAMESPACE}${roomId}`
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function generateToken(bytes = 32): string {
  const buffer = new Uint8Array(bytes)
  crypto.getRandomValues(buffer)
  return Array.from(buffer, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function roomUrl(roomId: string): string {
  if (typeof window === 'undefined') return `?room=${roomId}`
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  url.searchParams.set('room', roomId)
  return url.toString()
}

/** Accepts a 6-character code, a full invite URL or a pasted link. */
export function parseRoomCodeInput(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const looksLikeUrl = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
  try {
    const url = new URL(trimmed)
    const param = url.searchParams.get('room')
    if (param) {
      const code = normalizeRoomCode(param)
      return isValidRoomCode(code) ? code : null
    }
    // A URL without a room parameter is not a room code, even if its host
    // starts with six valid letters.
    if (looksLikeUrl || url.protocol === 'http:' || url.protocol === 'https:') return null
  } catch {
    // Not a URL; fall through to the plain code parser.
    if (looksLikeUrl) return null
  }
  const code = normalizeRoomCode(trimmed)
  return isValidRoomCode(code) ? code : null
}

export function readRoomParam(): string | null {
  if (typeof window === 'undefined') return null
  const value = new URLSearchParams(window.location.search).get('room')
  if (!value) return null
  const code = normalizeRoomCode(value)
  return isValidRoomCode(code) ? code : null
}

/** Keeps the current room code in the address bar so reloads reconnect. */
export function setRoomParam(roomId: string): void {
  if (typeof window === 'undefined') return
  try {
    const url = new URL(window.location.href)
    if (url.searchParams.get('room') === roomId) return
    url.searchParams.set('room', roomId)
    window.history.replaceState({}, '', url.pathname + url.search + url.hash)
  } catch {
    // URL updates are a convenience; joining still works without them.
  }
}

export function clearRoomParam(): void {
  if (typeof window === 'undefined') return
  try {
    const url = new URL(window.location.href)
    if (!url.searchParams.has('room')) return
    url.searchParams.delete('room')
    window.history.replaceState({}, '', url.pathname + url.search + url.hash)
  } catch {
    // A failed URL cleanup must never block leaving a room.
  }
}
