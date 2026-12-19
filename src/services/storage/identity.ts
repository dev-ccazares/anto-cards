import {
  CARD_ART_IDS,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  PLAYER_COLOR_KEYS,
  type Difficulty,
  type PersistedGameState,
} from '../../types/game'
import { generateToken, generateUuid } from '../../utils/ids'
import {
  STORAGE_KEYS,
  readJson,
  readString,
  removeKey,
  writeJson,
  writeString,
} from '../../utils/localStore'

export interface PlayerIdentity {
  id: string
  token: string
}

export interface RoomBinding {
  roomId: string
  playerId: string
  token: string
  name: string
  role: 'host' | 'guest'
}

export interface HostRoom {
  roomId: string
  playerId: string
  token: string
  name: string
}

export interface SoloResult {
  misses: number
  timeMs: number
}

export interface SoloDifficultyStats {
  plays: number
  bestMisses: number | null
  bestTimeMs: number | null
}

export type SoloStats = Record<Difficulty, SoloDifficultyStats>

const EMPTY_SOLO_STATS: SoloStats = {
  easy: { plays: 0, bestMisses: null, bestTimeMs: null },
  normal: { plays: 0, bestMisses: null, bestTimeMs: null },
  hard: { plays: 0, bestMisses: null, bestTimeMs: null },
}

export function getOrCreatePlayerIdentity(): PlayerIdentity {
  let id = readString(STORAGE_KEYS.playerId)
  let token = readString(STORAGE_KEYS.playerToken)
  if (!id) {
    id = generateUuid()
    writeString(STORAGE_KEYS.playerId, id)
  }
  if (!token) {
    token = generateToken()
    writeString(STORAGE_KEYS.playerToken, token)
  }
  return { id, token }
}

export function readPlayerName(): string {
  return readString(STORAGE_KEYS.playerName)?.trim() ?? ''
}

export function savePlayerName(name: string): void {
  writeString(STORAGE_KEYS.playerName, name.trim().slice(0, 40))
}

export function getRoomBinding(): RoomBinding | null {
  const value = readJson<RoomBinding>(STORAGE_KEYS.roomBinding)
  if (
    !value ||
    typeof value.roomId !== 'string' ||
    typeof value.playerId !== 'string' ||
    typeof value.token !== 'string' ||
    typeof value.name !== 'string' ||
    (value.role !== 'host' && value.role !== 'guest')
  ) {
    return null
  }
  return value
}

export function saveRoomBinding(binding: RoomBinding): void {
  writeJson(STORAGE_KEYS.roomBinding, binding)
}

export function clearRoomBinding(): void {
  removeKey(STORAGE_KEYS.roomBinding)
}

export function getHostRoom(): HostRoom | null {
  const value = readJson<HostRoom>(STORAGE_KEYS.hostRoom)
  if (
    !value ||
    typeof value.roomId !== 'string' ||
    typeof value.playerId !== 'string' ||
    typeof value.token !== 'string' ||
    typeof value.name !== 'string'
  ) {
    return null
  }
  return value
}

export function saveHostRoom(room: HostRoom): void {
  writeJson(STORAGE_KEYS.hostRoom, room)
}

export function clearHostRoom(): void {
  removeKey(STORAGE_KEYS.hostRoom)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPersistedGameState(value: unknown): value is PersistedGameState {
  if (!isRecord(value)) return false
  if (value.status !== 'lobby' && value.status !== 'playing' && value.status !== 'finished') {
    return false
  }
  if (!(DIFFICULTY_ORDER as readonly unknown[]).includes(value.difficulty)) return false
  if (!Array.isArray(value.cards) || !Array.isArray(value.players)) return false
  if (!Array.isArray(value.flippedCardIds) || !Array.isArray(value.winnerIds)) return false
  const cardsOk = value.cards.every(
    (card) =>
      isRecord(card) &&
      typeof card.id === 'string' &&
      typeof card.art === 'string' &&
      (CARD_ART_IDS as readonly string[]).includes(card.art) &&
      typeof card.faceUp === 'boolean' &&
      (card.matchedBy === null || typeof card.matchedBy === 'string'),
  )
  const playersOk = value.players.every(
    (player) =>
      isRecord(player) &&
      typeof player.id === 'string' &&
      typeof player.name === 'string' &&
      typeof player.isHost === 'boolean' &&
      typeof player.connected === 'boolean' &&
      typeof player.pairs === 'number' &&
      typeof player.color === 'string' &&
      (PLAYER_COLOR_KEYS as readonly string[]).includes(player.color),
  )
  if (!cardsOk || !playersOk) return false
  if (typeof value.moves !== 'number' || typeof value.misses !== 'number') return false
  if (typeof value.resolving !== 'boolean') return false
  if (typeof value.version !== 'number') return false
  if (value.turnPlayerId !== null && typeof value.turnPlayerId !== 'string') return false
  if (value.startedAt !== null && typeof value.startedAt !== 'number') return false
  if (value.finishedAt !== null && typeof value.finishedAt !== 'number') return false
  if (value.lastEvent !== null && !isRecord(value.lastEvent)) return false

  const expectedCards = DIFFICULTIES[value.difficulty as Difficulty].pairs * 2
  if (value.status !== 'lobby' && value.cards.length !== expectedCards) return false
  if (value.status === 'lobby' && value.cards.length !== 0) return false
  return true
}

export function saveHostGame(roomId: string, state: PersistedGameState): void {
  writeJson(STORAGE_KEYS.hostGame, { roomId, state })
}

export function loadHostGame(roomId: string): PersistedGameState | null {
  const saved = readJson<{ roomId?: unknown; state?: unknown }>(STORAGE_KEYS.hostGame)
  if (!saved || saved.roomId !== roomId || !isPersistedGameState(saved.state)) return null
  return saved.state
}

export function clearHostGame(): void {
  removeKey(STORAGE_KEYS.hostGame)
}

function normalizeStats(value: Partial<SoloStats> | null): SoloStats {
  const result: SoloStats = {
    easy: { ...EMPTY_SOLO_STATS.easy },
    normal: { ...EMPTY_SOLO_STATS.normal },
    hard: { ...EMPTY_SOLO_STATS.hard },
  }
  for (const difficulty of DIFFICULTY_ORDER) {
    const saved = value?.[difficulty]
    if (!saved) continue
    result[difficulty] = {
      plays: Number.isFinite(saved.plays) ? Math.max(0, Math.floor(saved.plays)) : 0,
      bestMisses:
        typeof saved.bestMisses === 'number' && Number.isFinite(saved.bestMisses)
          ? Math.max(0, Math.floor(saved.bestMisses))
          : null,
      bestTimeMs:
        typeof saved.bestTimeMs === 'number' && Number.isFinite(saved.bestTimeMs)
          ? Math.max(0, Math.floor(saved.bestTimeMs))
          : null,
    }
  }
  return result
}

export function loadSoloStats(): SoloStats {
  return normalizeStats(readJson<Partial<SoloStats>>(STORAGE_KEYS.soloStats))
}

export function saveSoloResult(difficulty: Difficulty, result: SoloResult): SoloStats {
  const stats = loadSoloStats()
  const current = stats[difficulty]
  stats[difficulty] = {
    plays: current.plays + 1,
    bestMisses:
      current.bestMisses === null ? result.misses : Math.min(current.bestMisses, result.misses),
    bestTimeMs:
      current.bestTimeMs === null ? result.timeMs : Math.min(current.bestTimeMs, result.timeMs),
  }
  writeJson(STORAGE_KEYS.soloStats, stats)
  return stats
}
