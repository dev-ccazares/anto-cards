export const DIFFICULTY_ORDER = ['easy', 'normal', 'hard'] as const

export type Difficulty = (typeof DIFFICULTY_ORDER)[number]

export const DIFFICULTIES: Record<
  Difficulty,
  {
    label: string
    shortLabel: string
    pairs: number
    columns: number
    description: string
  }
> = {
  easy: {
    label: 'Fácil',
    shortLabel: 'Fácil',
    pairs: 6,
    columns: 3,
    description: '6 parejas · 12 cartas',
  },
  normal: {
    label: 'Normal',
    shortLabel: 'Normal',
    pairs: 8,
    columns: 4,
    description: '8 parejas · 16 cartas',
  },
  hard: {
    label: 'Reto',
    shortLabel: 'Reto',
    pairs: 10,
    columns: 4,
    description: '10 parejas · 20 cartas',
  },
}

export const CARD_ART_IDS = [
  'bear',
  'bunny',
  'cat',
  'frog',
  'panda',
  'penguin',
  'pig',
  'fox',
  'koala',
  'lion',
  'turtle',
  'whale',
] as const

export type CardArtId = (typeof CARD_ART_IDS)[number]

export const CARD_ART_LABELS: Record<CardArtId, string> = {
  bear: 'Osito',
  bunny: 'Conejito',
  cat: 'Gatito',
  frog: 'Rana',
  panda: 'Panda',
  penguin: 'Pingüino',
  pig: 'Cerdito',
  fox: 'Zorro',
  koala: 'Koala',
  lion: 'León',
  turtle: 'Tortuga',
  whale: 'Ballena',
}

export const PLAYER_COLOR_KEYS = [
  'rose',
  'sky',
  'mint',
  'butter',
  'lilac',
  'peach',
  'teal',
  'plum',
] as const

export type PlayerColorKey = (typeof PLAYER_COLOR_KEYS)[number]

export type GameStatus = 'lobby' | 'playing' | 'finished'

export interface PlayerSeed {
  id: string
  name: string
  isHost: boolean
  connected: boolean
}

export interface PlayerState extends PlayerSeed {
  pairs: number
  color: PlayerColorKey
}

export interface CardState {
  id: string
  art: CardArtId
  faceUp: boolean
  matchedBy: string | null
}

/** A card as seen by a device. Hidden cards never carry their artwork. */
export interface PublicCard {
  id: string
  art: CardArtId | null
  faceUp: boolean
  matchedBy: string | null
}

export type GameEvent =
  | { id: string; at: number; type: 'start'; playerId: string }
  | {
      id: string
      at: number
      type: 'flip'
      playerId: string
      cardId: string
      art: CardArtId
    }
  | {
      id: string
      at: number
      type: 'match'
      playerId: string
      cardIds: [string, string]
      art: CardArtId
      pairs: number
    }
  | {
      id: string
      at: number
      type: 'miss'
      playerId: string
      cardIds: [string, string]
      nextPlayerId: string | null
    }
  | { id: string; at: number; type: 'turn'; playerId: string }
  | { id: string; at: number; type: 'finish'; winnerIds: string[] }
  | { id: string; at: number; type: 'join'; playerId: string; name: string }
  | { id: string; at: number; type: 'leave'; playerId: string; name: string }
  | { id: string; at: number; type: 'reset' }
  | { id: string; at: number; type: 'difficulty'; difficulty: Difficulty }

export interface GameSnapshot {
  status: GameStatus
  difficulty: Difficulty
  cards: PublicCard[]
  players: PlayerState[]
  turnPlayerId: string | null
  flippedCardIds: string[]
  moves: number
  misses: number
  totalPairs: number
  resolving: boolean
  lastEvent: GameEvent | null
  startedAt: number | null
  finishedAt: number | null
  winnerIds: string[]
  version: number
}

/** Full host-only state, safe to persist in localStorage. */
export interface PersistedGameState {
  status: GameStatus
  difficulty: Difficulty
  cards: CardState[]
  players: PlayerState[]
  turnPlayerId: string | null
  flippedCardIds: string[]
  moves: number
  misses: number
  resolving: boolean
  lastEvent: GameEvent | null
  startedAt: number | null
  finishedAt: number | null
  winnerIds: string[]
  version: number
}

export function playerName(players: PlayerState[], id: string | null): string {
  if (!id) return ''
  return players.find((player) => player.id === id)?.name ?? 'Amiguito'
}

export function playerColor(players: PlayerState[], id: string | null): PlayerColorKey {
  if (!id) return 'rose'
  return players.find((player) => player.id === id)?.color ?? 'rose'
}

export function sortedRanking(players: PlayerState[]): PlayerState[] {
  return [...players].sort((a, b) => b.pairs - a.pairs || a.name.localeCompare(b.name))
}

export function winnerNames(players: PlayerState[], winnerIds: string[]): string[] {
  return winnerIds.map((id) => playerName(players, id)).filter(Boolean)
}
