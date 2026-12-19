import {
  CARD_ART_IDS,
  DIFFICULTIES,
  PLAYER_COLOR_KEYS,
  type CardState,
  type Difficulty,
  type GameEvent,
  type GameSnapshot,
  type PersistedGameState,
  type PlayerColorKey,
  type PlayerSeed,
  type PlayerState,
} from '../types/game'

export interface GameAuthorityOptions {
  onSnapshot: (snapshot: GameSnapshot) => void
  mismatchDelayMs?: number
  random?: () => number
  now?: () => number
}

export type FlipResult =
  | { ok: true }
  | { ok: false; code: string; message: string }

const DEFAULT_MISMATCH_DELAY_MS = 1_100
const DEFAULT_PLAYER_NAME = 'Amiguito'

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never
type GameEventInput = DistributiveOmit<GameEvent, 'id' | 'at'>

function clampName(name: string): string {
  return name.trim().slice(0, 40) || DEFAULT_PLAYER_NAME
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1))
    const current = copy[index] as T
    copy[index] = copy[target] as T
    copy[target] = current
  }
  return copy
}

function makeDeck(pairs: number, random: () => number): CardState[] {
  const arts = shuffled([...CARD_ART_IDS], random).slice(0, pairs)
  const cards: CardState[] = []
  for (const art of arts) {
    cards.push({ id: `${art}-1`, art, faceUp: false, matchedBy: null })
    cards.push({ id: `${art}-2`, art, faceUp: false, matchedBy: null })
  }
  return shuffled(cards, random)
}

function emptyState(): PersistedGameState {
  return {
    status: 'lobby',
    difficulty: 'normal',
    cards: [],
    players: [],
    turnPlayerId: null,
    flippedCardIds: [],
    moves: 0,
    misses: 0,
    resolving: false,
    lastEvent: null,
    startedAt: null,
    finishedAt: null,
    winnerIds: [],
    version: 0,
  }
}

function cloneState(state: PersistedGameState): PersistedGameState {
  return {
    ...state,
    cards: state.cards.map((card) => ({ ...card })),
    players: state.players.map((player) => ({ ...player })),
    flippedCardIds: [...state.flippedCardIds],
    winnerIds: [...state.winnerIds],
    lastEvent: state.lastEvent ? ({ ...state.lastEvent } as GameEvent) : null,
  }
}

/**
 * Authoritative memory-pairs game. The host owns one instance; solo mode owns
 * another. A mismatch keeps both cards visible for a moment, then hides them
 * and passes the turn. A match keeps the turn and the cards stay visible.
 */
export class GameAuthority {
  private state: PersistedGameState = emptyState()
  private readonly onSnapshot: (snapshot: GameSnapshot) => void
  private readonly mismatchDelayMs: number
  private readonly random: () => number
  private readonly now: () => number
  private timer: ReturnType<typeof setTimeout> | null = null
  private eventSeq = 0
  private disposed = false

  constructor(options: GameAuthorityOptions) {
    this.onSnapshot = options.onSnapshot
    this.mismatchDelayMs = options.mismatchDelayMs ?? DEFAULT_MISMATCH_DELAY_MS
    this.random = options.random ?? Math.random
    this.now = options.now ?? (() => Date.now())
  }

  getSnapshot(): GameSnapshot {
    const { state } = this
    return {
      status: state.status,
      difficulty: state.difficulty,
      cards: state.cards.map((card) => ({
        id: card.id,
        // Hidden cards never reveal their artwork over the wire.
        art: card.faceUp || card.matchedBy ? card.art : null,
        faceUp: card.faceUp,
        matchedBy: card.matchedBy,
      })),
      players: state.players.map((player) => ({ ...player })),
      turnPlayerId: state.turnPlayerId,
      flippedCardIds: [...state.flippedCardIds],
      moves: state.moves,
      misses: state.misses,
      totalPairs: DIFFICULTIES[state.difficulty].pairs,
      resolving: state.resolving,
      lastEvent: state.lastEvent,
      startedAt: state.startedAt,
      finishedAt: state.finishedAt,
      winnerIds: [...state.winnerIds],
      version: state.version,
    }
  }

  exportState(): PersistedGameState {
    return cloneState(this.state)
  }

  /**
   * Restores a host game after a reload. In-flight mismatches are resolved
   * immediately because their timer belonged to the old page.
   */
  restoreState(saved: PersistedGameState): void {
    this.cancelTimer()
    const next = cloneState(saved)
    next.version = Math.max(1, Math.floor(next.version) || 1)
    next.players = next.players.map((player) => ({
      ...player,
      connected: player.isHost,
    }))

    if (next.status === 'playing') {
      if (next.cards.length !== DIFFICULTIES[next.difficulty].pairs * 2) {
        this.state = emptyState()
        return
      }
      if (next.resolving || next.flippedCardIds.length >= 2) {
        const flipped = new Set(next.flippedCardIds)
        for (const card of next.cards) {
          if (flipped.has(card.id)) card.faceUp = false
        }
        next.flippedCardIds = []
        next.resolving = false
        next.turnPlayerId = this.nextConnectedId(next, next.turnPlayerId)
      }
      if (!next.turnPlayerId || !next.players.some((player) => player.id === next.turnPlayerId && player.connected)) {
        next.turnPlayerId =
          next.players.find((player) => player.isHost && player.connected)?.id ??
          next.players.find((player) => player.connected)?.id ??
          null
      }
    }

    if (next.status === 'finished' && next.cards.length === 0) {
      this.state = emptyState()
      return
    }

    this.state = next
    this.eventSeq = Math.max(this.eventSeq, next.version)
  }

  setDifficulty(difficulty: Difficulty): void {
    if (this.state.difficulty === difficulty) return
    if (this.state.status !== 'lobby') return
    this.state.difficulty = difficulty
    this.state.lastEvent = this.makeEvent({
      type: 'difficulty',
      difficulty,
    })
    this.emit()
  }

  addPlayer(seed: PlayerSeed): void {
    const name = clampName(seed.name)
    const existing = this.state.players.find((player) => player.id === seed.id)
    if (existing) {
      const changed =
        existing.name !== name ||
        existing.connected !== seed.connected ||
        existing.isHost !== seed.isHost
      existing.name = name
      existing.connected = seed.connected
      existing.isHost = seed.isHost
      if (this.state.status === 'playing' && !this.state.turnPlayerId && seed.connected) {
        this.state.turnPlayerId = seed.id
        this.state.lastEvent = this.makeEvent({ type: 'turn', playerId: seed.id })
        this.emit()
        return
      }
      if (changed) this.emit()
      return
    }

    const color = this.nextColor()
    const player: PlayerState = {
      id: seed.id,
      name,
      isHost: seed.isHost,
      connected: seed.connected,
      pairs: 0,
      color,
    }
    this.state.players.push(player)

    if (this.state.status === 'playing' && !this.state.turnPlayerId && seed.connected) {
      this.state.turnPlayerId = seed.id
    }
    this.state.lastEvent = this.makeEvent({
      type: 'join',
      playerId: seed.id,
      name,
    })
    this.emit()
  }

  removePlayer(playerId: string): void {
    const index = this.state.players.findIndex((player) => player.id === playerId)
    if (index === -1) return
    const [removed] = this.state.players.splice(index, 1)
    if (!removed) return

    if (this.state.status === 'playing' && this.state.turnPlayerId === playerId && !this.state.resolving) {
      this.state.turnPlayerId = this.firstConnectedId()
    }
    this.state.lastEvent = this.makeEvent({
      type: 'leave',
      playerId,
      name: removed.name,
    })
    this.emit()
  }

  renamePlayer(playerId: string, name: string): void {
    const player = this.state.players.find((entry) => entry.id === playerId)
    if (!player) return
    const next = clampName(name)
    if (player.name === next) return
    player.name = next
    this.emit()
  }

  setConnected(playerId: string, connected: boolean): void {
    const player = this.state.players.find((entry) => entry.id === playerId)
    if (!player || player.connected === connected) return
    player.connected = connected

    if (this.state.status === 'playing') {
      if (!connected && this.state.turnPlayerId === playerId && !this.state.resolving) {
        this.state.turnPlayerId = this.nextConnectedId(this.state, playerId)
        if (this.state.turnPlayerId) {
          this.state.lastEvent = this.makeEvent({
            type: 'turn',
            playerId: this.state.turnPlayerId,
          })
        }
      } else if (connected && !this.state.turnPlayerId) {
        this.state.turnPlayerId = playerId
        this.state.lastEvent = this.makeEvent({ type: 'turn', playerId })
      }
    }

    this.emit()
  }

  startGame(difficulty: Difficulty): boolean {
    const connected = this.state.players.filter((player) => player.connected)
    if (connected.length === 0) return false

    this.cancelTimer()
    this.state.difficulty = difficulty
    this.state.players = connected.map((player) => ({ ...player, pairs: 0 }))
    this.state.cards = makeDeck(DIFFICULTIES[difficulty].pairs, this.random)
    this.state.status = 'playing'
    this.state.turnPlayerId = this.state.players[0]?.id ?? null
    this.state.flippedCardIds = []
    this.state.moves = 0
    this.state.misses = 0
    this.state.resolving = false
    this.state.startedAt = this.now()
    this.state.finishedAt = null
    this.state.winnerIds = []
    this.state.lastEvent = this.state.turnPlayerId
      ? this.makeEvent({ type: 'start', playerId: this.state.turnPlayerId })
      : null
    this.emit()
    return true
  }

  rematch(difficulty: Difficulty): boolean {
    return this.startGame(difficulty)
  }

  backToLobby(): void {
    this.cancelTimer()
    this.state.status = 'lobby'
    this.state.cards = []
    this.state.players = this.state.players
      .filter((player) => player.connected)
      .map((player) => ({ ...player, pairs: 0 }))
    this.state.turnPlayerId = null
    this.state.flippedCardIds = []
    this.state.moves = 0
    this.state.misses = 0
    this.state.resolving = false
    this.state.startedAt = null
    this.state.finishedAt = null
    this.state.winnerIds = []
    this.state.lastEvent = this.makeEvent({ type: 'reset' })
    this.emit()
  }

  flip(playerId: string, cardId: string): FlipResult {
    if (this.state.status !== 'playing') {
      return { ok: false, code: 'not_playing', message: 'La partida no está en marcha.' }
    }
    if (this.state.resolving) {
      return { ok: false, code: 'resolving', message: 'Espera a que se volteen las cartas.' }
    }
    if (!this.state.turnPlayerId || this.state.turnPlayerId !== playerId) {
      return { ok: false, code: 'not_your_turn', message: 'Todavía no es tu turno.' }
    }
    if (this.state.flippedCardIds.length >= 2) {
      return { ok: false, code: 'wait', message: 'Espera un momento.' }
    }

    const card = this.state.cards.find((entry) => entry.id === cardId)
    if (!card) {
      return { ok: false, code: 'unknown_card', message: 'Esa carta no existe.' }
    }
    if (card.matchedBy) {
      return { ok: false, code: 'already_matched', message: 'Esa pareja ya está encontrada.' }
    }
    if (card.faceUp) {
      return { ok: false, code: 'already_face_up', message: 'Esa carta ya está volteada.' }
    }

    card.faceUp = true
    this.state.flippedCardIds.push(card.id)

    if (this.state.flippedCardIds.length === 1) {
      this.state.lastEvent = this.makeEvent({
        type: 'flip',
        playerId,
        cardId: card.id,
        art: card.art,
      })
      this.emit()
      return { ok: true }
    }

    const firstId = this.state.flippedCardIds[0]
    const first = firstId
      ? this.state.cards.find((entry) => entry.id === firstId)
      : undefined
    if (!first) {
      this.state.flippedCardIds = []
      this.emit()
      return { ok: false, code: 'unknown_card', message: 'No pudimos encontrar la primera carta.' }
    }

    this.state.moves += 1
    const player = this.state.players.find((entry) => entry.id === playerId)
    if (!player) {
      return { ok: false, code: 'not_a_player', message: 'No estás en esta partida.' }
    }

    if (first.art === card.art) {
      first.matchedBy = playerId
      card.matchedBy = playerId
      player.pairs += 1
      this.state.flippedCardIds = []
      this.state.lastEvent = this.makeEvent({
        type: 'match',
        playerId,
        cardIds: [first.id, card.id],
        art: card.art,
        pairs: player.pairs,
      })

      const foundPairs = this.state.players.reduce((total, entry) => total + entry.pairs, 0)
      if (foundPairs >= DIFFICULTIES[this.state.difficulty].pairs) {
        this.finish()
      } else {
        this.emit()
      }
      return { ok: true }
    }

    this.state.misses += 1
    this.state.resolving = true
    this.state.lastEvent = this.makeEvent({
      type: 'miss',
      playerId,
      cardIds: [first.id, card.id],
      nextPlayerId: this.nextConnectedId(this.state, playerId),
    })
    this.emit()

    this.cancelTimer()
    this.timer = setTimeout(() => {
      this.timer = null
      const flipped = new Set(this.state.flippedCardIds)
      for (const entry of this.state.cards) {
        if (flipped.has(entry.id)) entry.faceUp = false
      }
      this.state.flippedCardIds = []
      this.state.resolving = false
      const next = this.nextConnectedId(this.state, playerId)
      this.state.turnPlayerId = next
      if (next) {
        this.state.lastEvent = this.makeEvent({ type: 'turn', playerId: next })
      }
      this.emit()
    }, this.mismatchDelayMs)

    return { ok: true }
  }

  dispose(): void {
    this.disposed = true
    this.cancelTimer()
  }

  private finish(): void {
    this.cancelTimer()
    this.state.status = 'finished'
    this.state.turnPlayerId = null
    this.state.flippedCardIds = []
    this.state.resolving = false
    this.state.finishedAt = this.now()
    const best = Math.max(0, ...this.state.players.map((player) => player.pairs))
    this.state.winnerIds =
      best > 0
        ? this.state.players.filter((player) => player.pairs === best).map((player) => player.id)
        : []
    this.state.lastEvent = this.makeEvent({
      type: 'finish',
      winnerIds: [...this.state.winnerIds],
    })
    this.emit()
  }

  private emit(): void {
    if (this.disposed) return
    this.state.version += 1
    this.onSnapshot(this.getSnapshot())
  }

  private makeEvent(event: GameEventInput): GameEvent {
    this.eventSeq += 1
    return {
      ...event,
      id: `event-${this.eventSeq}`,
      at: this.now(),
    } as GameEvent
  }

  private nextColor(): PlayerColorKey {
    const used = new Set(this.state.players.map((player) => player.color))
    return (
      PLAYER_COLOR_KEYS.find((color) => !used.has(color)) ??
      PLAYER_COLOR_KEYS[this.state.players.length % PLAYER_COLOR_KEYS.length] ??
      'rose'
    )
  }

  private firstConnectedId(): string | null {
    return this.state.players.find((player) => player.connected)?.id ?? null
  }

  private nextConnectedId(
    state: PersistedGameState,
    fromId: string | null,
  ): string | null {
    const players = state.players
    if (players.length === 0) return null
    const index = fromId ? players.findIndex((player) => player.id === fromId) : -1
    if (index === -1) return players.find((player) => player.connected)?.id ?? null

    for (let offset = 1; offset <= players.length; offset += 1) {
      const candidate = players[(index + offset) % players.length]
      if (candidate?.connected) return candidate.id
    }
    return players.find((player) => player.id === fromId && player.connected)?.id ?? null
  }

  private cancelTimer(): void {
    if (!this.timer) return
    clearTimeout(this.timer)
    this.timer = null
  }
}
