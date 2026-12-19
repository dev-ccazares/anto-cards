import {
  CARD_ART_IDS,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  PLAYER_COLOR_KEYS,
  type CardArtId,
  type Difficulty,
  type GameEvent,
  type GameSnapshot,
  type PlayerColorKey,
  type PlayerState,
  type PublicCard,
} from './game'

export const PROTOCOL_VERSION = 1 as const

export interface HelloPayload {
  roomId: string
  playerId: string
  token: string
  name: string
}

export interface WelcomePayload {
  roomId: string
  hostName: string
  you: { playerId: string; name: string }
  snapshot: GameSnapshot
  resumed: boolean
}

export interface GameStatePayload {
  snapshot: GameSnapshot
}

export interface FlipPayload {
  cardId: string
}

export interface StateSyncPayload {
  reason?: string
}

export interface RoomClosedPayload {
  reason: string
}

export interface PingPayload {
  nonce: string
}

export interface PongPayload {
  nonce: string
}

export type SessionRejectedReason =
  | 'invalid_session'
  | 'room_mismatch'
  | 'kicked'
  | 'unknown'

export interface SessionRejectedPayload {
  reason: SessionRejectedReason
  message: string
}

export interface ErrorPayload {
  code: string
  message: string
}

export interface MessagePayloads {
  HELLO: HelloPayload
  WELCOME: WelcomePayload
  GAME_STATE: GameStatePayload
  FLIP: FlipPayload
  STATE_SYNC: StateSyncPayload
  ROOM_CLOSED: RoomClosedPayload
  PING: PingPayload
  PONG: PongPayload
  SESSION_REJECTED: SessionRejectedPayload
  ERROR: ErrorPayload
}

export type MessageType = keyof MessagePayloads

export type Message = {
  [K in MessageType]: {
    v: typeof PROTOCOL_VERSION
    id: string
    type: K
    ts: number
    payload: MessagePayloads[K]
  }
}[MessageType]

export type MessageOf<T extends MessageType> = Extract<Message, { type: T }>

export const MESSAGE_TYPES: MessageType[] = [
  'HELLO',
  'WELCOME',
  'GAME_STATE',
  'FLIP',
  'STATE_SYNC',
  'ROOM_CLOSED',
  'PING',
  'PONG',
  'SESSION_REJECTED',
  'ERROR',
]

export const GAME_EVENT_TYPES: GameEvent['type'][] = [
  'start',
  'flip',
  'match',
  'miss',
  'turn',
  'finish',
  'join',
  'leave',
  'reset',
  'difficulty',
]

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isString(value: unknown, max = 500): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= max
}

function isOptionalString(value: unknown, max = 500): value is string | undefined {
  return value === undefined || (typeof value === 'string' && value.length <= max)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value)
}

function isBoundedInt(value: unknown, min: number, max: number): value is number {
  return isInt(value) && value >= min && value <= max
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean'
}

function isDifficulty(value: unknown): value is Difficulty {
  return typeof value === 'string' && (DIFFICULTY_ORDER as readonly string[]).includes(value)
}

function isArt(value: unknown): value is CardArtId {
  return typeof value === 'string' && (CARD_ART_IDS as readonly string[]).includes(value)
}

function isPlayerColor(value: unknown): value is PlayerColorKey {
  return typeof value === 'string' && (PLAYER_COLOR_KEYS as readonly string[]).includes(value)
}

function isPlayer(value: unknown): value is PlayerState {
  if (!isRecord(value)) return false
  return (
    isString(value.id, 100) &&
    isString(value.name, 80) &&
    isBoolean(value.isHost) &&
    isBoolean(value.connected) &&
    isBoundedInt(value.pairs, 0, 20) &&
    isPlayerColor(value.color)
  )
}

function isPublicCard(value: unknown): value is PublicCard {
  if (!isRecord(value)) return false
  return (
    isString(value.id, 100) &&
    (value.art === null || isArt(value.art)) &&
    isBoolean(value.faceUp) &&
    (value.matchedBy === null || isString(value.matchedBy, 100))
  )
}

function isStringTuple(value: unknown): value is [string, string] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((entry) => isString(entry, 100))
  )
}

function isGameEvent(value: unknown): value is GameEvent {
  if (!isRecord(value)) return false
  if (!isString(value.id, 100) || !isFiniteNumber(value.at)) return false
  if (typeof value.type !== 'string' || !(GAME_EVENT_TYPES as string[]).includes(value.type)) {
    return false
  }

  switch (value.type) {
    case 'start':
    case 'turn':
      return isString(value.playerId, 100)
    case 'flip':
      return isString(value.playerId, 100) && isString(value.cardId, 100) && isArt(value.art)
    case 'match':
      return (
        isString(value.playerId, 100) &&
        isStringTuple(value.cardIds) &&
        isArt(value.art) &&
        isBoundedInt(value.pairs, 1, 20)
      )
    case 'miss':
      return (
        isString(value.playerId, 100) &&
        isStringTuple(value.cardIds) &&
        (value.nextPlayerId === null || isString(value.nextPlayerId, 100))
      )
    case 'finish':
      return (
        Array.isArray(value.winnerIds) &&
        value.winnerIds.length <= 16 &&
        value.winnerIds.every((id) => isString(id, 100))
      )
    case 'join':
    case 'leave':
      return isString(value.playerId, 100) && isString(value.name, 80)
    case 'reset':
      return true
    case 'difficulty':
      return isDifficulty(value.difficulty)
    default:
      return false
  }
}

export function isGameSnapshot(value: unknown): value is GameSnapshot {
  if (!isRecord(value)) return false
  if (
    value.status !== 'lobby' &&
    value.status !== 'playing' &&
    value.status !== 'finished'
  ) {
    return false
  }
  if (!isDifficulty(value.difficulty)) return false
  if (!Array.isArray(value.cards) || value.cards.length > 24) return false
  if (!value.cards.every(isPublicCard)) return false
  if (!Array.isArray(value.players) || value.players.length > 16) return false
  if (!value.players.every(isPlayer)) return false
  if (!Array.isArray(value.flippedCardIds) || value.flippedCardIds.length > 2) return false
  if (!value.flippedCardIds.every((id) => isString(id, 100))) return false
  if (!Array.isArray(value.winnerIds) || value.winnerIds.length > 16) return false
  if (!value.winnerIds.every((id) => isString(id, 100))) return false
  if (!isBoundedInt(value.moves, 0, 1_000)) return false
  if (!isBoundedInt(value.misses, 0, 1_000)) return false
  if (!isBoundedInt(value.totalPairs, 1, 12)) return false
  if (value.totalPairs !== DIFFICULTIES[value.difficulty].pairs) return false
  if (!isBoolean(value.resolving)) return false
  if (!isBoundedInt(value.version, 0, Number.MAX_SAFE_INTEGER)) return false
  if (value.turnPlayerId !== null && !isString(value.turnPlayerId, 100)) return false
  if (value.startedAt !== null && !isFiniteNumber(value.startedAt)) return false
  if (value.finishedAt !== null && !isFiniteNumber(value.finishedAt)) return false
  if (value.lastEvent !== null && !isGameEvent(value.lastEvent)) return false

  const expectedCards = DIFFICULTIES[value.difficulty].pairs * 2
  if (value.status === 'lobby' && value.cards.length !== 0) return false
  if (value.status !== 'lobby' && value.cards.length !== expectedCards) return false

  return true
}

function isHelloPayload(value: unknown): value is HelloPayload {
  if (!isRecord(value)) return false
  return (
    isString(value.roomId, 12) &&
    isString(value.playerId, 100) &&
    isString(value.token, 200) &&
    isString(value.name, 80)
  )
}

function isWelcomePayload(value: unknown): value is WelcomePayload {
  if (!isRecord(value)) return false
  if (!isRecord(value.you)) return false
  return (
    isString(value.roomId, 12) &&
    isString(value.hostName, 80) &&
    isString(value.you.playerId, 100) &&
    isString(value.you.name, 80) &&
    isBoolean(value.resumed) &&
    isGameSnapshot(value.snapshot)
  )
}

function validatePayload(type: MessageType, payload: unknown): boolean {
  if (!isRecord(payload)) return false
  switch (type) {
    case 'HELLO':
      return isHelloPayload(payload)
    case 'WELCOME':
      return isWelcomePayload(payload)
    case 'GAME_STATE':
      return isGameSnapshot(payload.snapshot)
    case 'FLIP':
      return isString(payload.cardId, 100)
    case 'STATE_SYNC':
      return isOptionalString(payload.reason, 200)
    case 'ROOM_CLOSED':
      return isString(payload.reason, 200)
    case 'PING':
      return isString(payload.nonce, 100)
    case 'PONG':
      return isString(payload.nonce, 100)
    case 'SESSION_REJECTED':
      return (
        (payload.reason === 'invalid_session' ||
          payload.reason === 'room_mismatch' ||
          payload.reason === 'kicked' ||
          payload.reason === 'unknown') &&
        isString(payload.message, 300)
      )
    case 'ERROR':
      return isString(payload.code, 80) && isString(payload.message, 300)
    default:
      return false
  }
}

function isMessageType(value: unknown): value is MessageType {
  return typeof value === 'string' && (MESSAGE_TYPES as string[]).includes(value)
}

/**
 * Validates an untrusted message at runtime. Returns null when the envelope or
 * the payload does not match the versioned protocol.
 */
export function parseMessage(raw: unknown): Message | null {
  let value: unknown = raw
  if (typeof raw === 'string') {
    if (raw.length > 250_000) return null
    try {
      value = JSON.parse(raw)
    } catch {
      return null
    }
  }
  if (!isRecord(value)) return null
  if (value.v !== PROTOCOL_VERSION) return null
  if (!isString(value.id, 100)) return null
  if (!isMessageType(value.type)) return null
  if (!isFiniteNumber(value.ts)) return null
  if (!validatePayload(value.type, value.payload)) return null
  return value as unknown as Message
}

export function makeMessage<T extends MessageType>(
  type: T,
  payload: MessagePayloads[T],
  idFactory: () => string = defaultIdFactory,
): MessageOf<T> {
  return {
    v: PROTOCOL_VERSION,
    id: idFactory(),
    type,
    ts: Date.now(),
    payload,
  } as MessageOf<T>
}

function defaultIdFactory(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}
