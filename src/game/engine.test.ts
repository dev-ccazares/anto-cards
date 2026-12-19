import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CardArtId, GameSnapshot } from '../types/game'
import { GameAuthority } from './engine'

function setup(guests: Array<{ id: string; name: string }> = []) {
  const clock = { value: 1_000 }
  const snapshots: GameSnapshot[] = []
  const authority = new GameAuthority({
    onSnapshot: (snapshot) => snapshots.push(snapshot),
    mismatchDelayMs: 1_000,
    random: () => 0.5,
    now: () => clock.value,
  })
  authority.addPlayer({ id: 'host', name: 'Ana', isHost: true, connected: true })
  for (const guest of guests) {
    authority.addPlayer({ id: guest.id, name: guest.name, isHost: false, connected: true })
  }
  return { authority, snapshots, clock }
}

function latest(snapshots: GameSnapshot[]): GameSnapshot {
  const snapshot = snapshots[snapshots.length - 1]
  if (!snapshot) throw new Error('No snapshot emitted yet')
  return snapshot
}

/** Flips both cards of the next available pair, in export order. */
function matchNextPair(authority: GameAuthority, playerId: string): CardArtId {
  const state = authority.exportState()
  const first = state.cards.find((card) => !card.matchedBy && !card.faceUp)
  if (!first) throw new Error('No cards left to match')
  const pair = state.cards.filter((card) => !card.matchedBy && !card.faceUp && card.art === first.art)
  expect(pair).toHaveLength(2)
  expect(authority.flip(playerId, pair[0]!.id)).toEqual({ ok: true })
  expect(authority.flip(playerId, pair[1]!.id)).toEqual({ ok: true })
  return first.art
}

/** Flips two face-down cards with different artwork to provoke a miss. */
function mismatch(authority: GameAuthority, playerId: string) {
  const state = authority.exportState()
  const available = state.cards.filter((card) => !card.matchedBy && !card.faceUp)
  const first = available[0]
  const second = available.find((card) => card.art !== first?.art)
  if (!first || !second) throw new Error('Not enough cards for a mismatch')
  expect(authority.flip(playerId, first.id)).toEqual({ ok: true })
  expect(authority.flip(playerId, second.id)).toEqual({ ok: true })
  return { first, second }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('GameAuthority', () => {
  it('starts a face-down deck that hides every artwork in public snapshots', () => {
    const { authority, snapshots } = setup([{ id: 'bea', name: 'Bea' }])
    authority.startGame('easy')

    const snapshot = latest(snapshots)
    expect(snapshot.status).toBe('playing')
    expect(snapshot.cards).toHaveLength(12)
    expect(snapshot.cards.every((card) => card.art === null)).toBe(true)
    expect(snapshot.cards.every((card) => !card.faceUp && card.matchedBy === null)).toBe(true)
    expect(snapshot.totalPairs).toBe(6)
    expect(snapshot.turnPlayerId).toBe('host')
    expect(snapshot.players.map((player) => player.id)).toEqual(['host', 'bea'])
    expect(snapshot.players.every((player) => player.pairs === 0)).toBe(true)
    expect(snapshot.lastEvent).toMatchObject({ type: 'start', playerId: 'host' })

    // The host-only state still knows the artwork of every card.
    const arts = authority.exportState().cards.map((card) => card.art)
    const counts = new Map<string, number>()
    for (const art of arts) counts.set(art, (counts.get(art) ?? 0) + 1)
    expect(new Set(arts).size).toBe(6)
    expect([...counts.values()].every((count) => count === 2)).toBe(true)
  })

  it('keeps the turn after a match and shows the matched cards with their art', () => {
    const { authority, snapshots } = setup([{ id: 'bea', name: 'Bea' }])
    authority.startGame('normal')

    const state = authority.exportState()
    const first = state.cards.find((card) => !card.matchedBy)!
    const partner = state.cards.find((card) => card.id !== first.id && card.art === first.art)!

    expect(authority.flip('host', first.id)).toEqual({ ok: true })
    let snapshot = latest(snapshots)
    expect(snapshot.lastEvent).toMatchObject({ type: 'flip', playerId: 'host', cardId: first.id })
    expect(snapshot.cards.filter((card) => card.faceUp)).toHaveLength(1)
    expect(snapshot.cards.find((card) => card.id === first.id)?.art).toBe(first.art)

    expect(authority.flip('host', partner.id)).toEqual({ ok: true })
    snapshot = latest(snapshots)
    expect(snapshot.lastEvent).toMatchObject({
      type: 'match',
      playerId: 'host',
      art: first.art,
      pairs: 1,
    })
    expect(snapshot.turnPlayerId).toBe('host')
    expect(snapshot.resolving).toBe(false)
    expect(snapshot.moves).toBe(1)
    expect(snapshot.flippedCardIds).toEqual([])

    const matched = snapshot.cards.filter((card) => card.matchedBy === 'host')
    expect(matched).toHaveLength(2)
    expect(matched.every((card) => card.faceUp && card.art === first.art)).toBe(true)
    expect(snapshot.players.find((player) => player.id === 'host')?.pairs).toBe(1)
  })

  it('keeps a mismatch visible briefly, then hides it and passes the turn in join order', () => {
    const { authority, snapshots } = setup([
      { id: 'bea', name: 'Bea' },
      { id: 'cami', name: 'Cami' },
    ])
    authority.startGame('easy')
    const { first, second } = mismatch(authority, 'host')

    let snapshot = latest(snapshots)
    expect(snapshot.resolving).toBe(true)
    expect(snapshot.misses).toBe(1)
    expect(snapshot.moves).toBe(1)
    expect(snapshot.flippedCardIds).toEqual([first.id, second.id])
    expect(snapshot.cards.find((card) => card.id === first.id)?.faceUp).toBe(true)
    expect(snapshot.cards.find((card) => card.id === first.id)?.art).toBe(first.art)
    expect(snapshot.lastEvent).toMatchObject({
      type: 'miss',
      playerId: 'host',
      nextPlayerId: 'bea',
    })

    // While the cards are still visible nobody may flip, not even the actor.
    expect(authority.flip('host', matchNextCardId(authority))).toMatchObject({ ok: false, code: 'resolving' })
    expect(authority.flip('bea', matchNextCardId(authority))).toMatchObject({ ok: false, code: 'resolving' })

    vi.advanceTimersByTime(999)
    expect(latest(snapshots).resolving).toBe(true)

    vi.advanceTimersByTime(1)
    snapshot = latest(snapshots)
    expect(snapshot.resolving).toBe(false)
    expect(snapshot.turnPlayerId).toBe('bea')
    expect(snapshot.flippedCardIds).toEqual([])
    expect(snapshot.cards.find((card) => card.id === first.id)?.faceUp).toBe(false)
    expect(snapshot.cards.find((card) => card.id === second.id)?.art).toBeNull()
    expect(snapshot.lastEvent).toMatchObject({ type: 'turn', playerId: 'bea' })

    // The next player in join order can now flip.
    expect(authority.flip('bea', matchNextCardId(authority))).toEqual({ ok: true })
  })

  it('lets a solo player keep playing after a miss', () => {
    const { authority, snapshots } = setup()
    authority.startGame('easy')
    mismatch(authority, 'host')
    vi.advanceTimersByTime(1_000)

    const snapshot = latest(snapshots)
    expect(snapshot.resolving).toBe(false)
    expect(snapshot.turnPlayerId).toBe('host')
    expect(snapshot.lastEvent).toMatchObject({ type: 'turn', playerId: 'host' })
    matchNextPair(authority, 'host')
    expect(latest(snapshots).players[0]?.pairs).toBe(1)
  })

  it('skips disconnected players during play while keeping their seat and pairs', () => {
    const { authority, snapshots } = setup([
      { id: 'bea', name: 'Bea' },
      { id: 'cami', name: 'Cami' },
    ])
    authority.startGame('easy')

    // Host keeps the turn after a match, then misses so Bea gets the turn.
    matchNextPair(authority, 'host')
    mismatch(authority, 'host')
    vi.advanceTimersByTime(1_000)
    expect(latest(snapshots).turnPlayerId).toBe('bea')

    // Bea finds a pair (keeps the turn) and then disconnects mid-turn.
    matchNextPair(authority, 'bea')
    expect(latest(snapshots).players.find((player) => player.id === 'bea')?.pairs).toBe(1)
    authority.setConnected('bea', false)

    let snapshot = latest(snapshots)
    expect(snapshot.turnPlayerId).toBe('cami')
    expect(snapshot.lastEvent).toMatchObject({ type: 'turn', playerId: 'cami' })
    expect(snapshot.players.map((player) => player.id)).toEqual(['host', 'bea', 'cami'])
    expect(snapshot.players.find((player) => player.id === 'bea')).toMatchObject({
      connected: false,
      pairs: 1,
    })
    expect(authority.flip('bea', matchNextCardId(authority))).toMatchObject({
      ok: false,
      code: 'not_your_turn',
    })

    // Cami misses: the turn goes back to host, skipping disconnected Bea.
    mismatch(authority, 'cami')
    expect(latest(snapshots).lastEvent).toMatchObject({
      type: 'miss',
      playerId: 'cami',
      nextPlayerId: 'host',
    })
    vi.advanceTimersByTime(1_000)
    expect(latest(snapshots).turnPlayerId).toBe('host')

    // Bea comes back with her old seat and pair count.
    authority.setConnected('bea', true)
    snapshot = latest(snapshots)
    expect(snapshot.turnPlayerId).toBe('host')
    expect(snapshot.players.find((player) => player.id === 'bea')).toMatchObject({
      connected: true,
      pairs: 1,
    })
  })

  it('does not pass the turn until the mismatch delay ends when the actor disconnects', () => {
    const { authority, snapshots } = setup([
      { id: 'bea', name: 'Bea' },
      { id: 'cami', name: 'Cami' },
    ])
    authority.startGame('easy')
    mismatch(authority, 'host')
    vi.advanceTimersByTime(1_000)
    expect(latest(snapshots).turnPlayerId).toBe('bea')

    mismatch(authority, 'bea')
    authority.setConnected('bea', false)
    expect(latest(snapshots).resolving).toBe(true)
    vi.advanceTimersByTime(1_000)

    const snapshot = latest(snapshots)
    expect(snapshot.resolving).toBe(false)
    expect(snapshot.turnPlayerId).toBe('cami')
  })

  it('finishes after every pair is found and declares the player with the most pairs as winner', () => {
    const { authority, snapshots, clock } = setup([{ id: 'bea', name: 'Bea' }])
    authority.startGame('easy')
    clock.value = 5_000

    for (let index = 0; index < 4; index += 1) {
      matchNextPair(authority, 'host')
    }
    expect(latest(snapshots).players.find((player) => player.id === 'host')?.pairs).toBe(4)

    mismatch(authority, 'host')
    vi.advanceTimersByTime(1_000)
    expect(latest(snapshots).turnPlayerId).toBe('bea')

    matchNextPair(authority, 'bea')
    expect(latest(snapshots).status).toBe('playing')
    expect(latest(snapshots).players.find((player) => player.id === 'bea')?.pairs).toBe(1)

    clock.value = 10_000
    matchNextPair(authority, 'bea')
    const snapshot = latest(snapshots)
    expect(snapshot.status).toBe('finished')
    expect(snapshot.turnPlayerId).toBeNull()
    expect(snapshot.startedAt).toBe(1_000)
    expect(snapshot.finishedAt).toBe(10_000)
    expect(snapshot.winnerIds).toEqual(['host'])
    expect(snapshot.lastEvent).toMatchObject({ type: 'finish', winnerIds: ['host'] })
    expect(snapshot.players.map((player) => player.pairs)).toEqual([4, 2])
    expect(snapshot.cards.every((card) => card.matchedBy !== null)).toBe(true)
    expect(authority.flip('host', 'anything')).toMatchObject({ ok: false, code: 'not_playing' })
  })

  it('declares a tie when the best players found the same number of pairs', () => {
    const { authority, snapshots } = setup([{ id: 'bea', name: 'Bea' }])
    authority.startGame('easy')

    for (let index = 0; index < 3; index += 1) {
      matchNextPair(authority, 'host')
    }
    mismatch(authority, 'host')
    vi.advanceTimersByTime(1_000)
    for (let index = 0; index < 3; index += 1) {
      matchNextPair(authority, 'bea')
    }

    const snapshot = latest(snapshots)
    expect(snapshot.status).toBe('finished')
    expect(snapshot.players.map((player) => player.pairs)).toEqual([3, 3])
    expect(snapshot.winnerIds).toEqual(['host', 'bea'])
  })

  it('rejects invalid flips with clear error codes', () => {
    const { authority } = setup([{ id: 'bea', name: 'Bea' }])
    expect(authority.flip('host', 'any')).toMatchObject({ ok: false, code: 'not_playing' })

    authority.startGame('easy')
    expect(authority.flip('bea', matchNextCardId(authority))).toMatchObject({
      ok: false,
      code: 'not_your_turn',
    })
    expect(authority.flip('host', 'missing-card')).toMatchObject({ ok: false, code: 'unknown_card' })

    const state = authority.exportState()
    const first = state.cards[0]!
    const partner = state.cards.find((card) => card.id !== first.id && card.art === first.art)!
    expect(authority.flip('host', first.id)).toEqual({ ok: true })
    expect(authority.flip('host', first.id)).toMatchObject({ ok: false, code: 'already_face_up' })
    expect(authority.flip('host', partner.id)).toEqual({ ok: true })
    expect(authority.flip('host', first.id)).toMatchObject({ ok: false, code: 'already_matched' })
  })

  it('only changes difficulty while in the lobby', () => {
    const { authority, snapshots } = setup()
    authority.setDifficulty('hard')
    expect(latest(snapshots).difficulty).toBe('hard')
    expect(latest(snapshots).totalPairs).toBe(10)

    authority.startGame('hard')
    expect(latest(snapshots).cards).toHaveLength(20)
    const version = latest(snapshots).version
    authority.setDifficulty('easy')
    expect(latest(snapshots).difficulty).toBe('hard')
    expect(latest(snapshots).version).toBe(version)
  })

  it('restores a saved game, resolves in-flight mismatches and keeps the host turn', () => {
    const original = setup([{ id: 'bea', name: 'Bea' }])
    original.authority.startGame('easy')
    matchNextPair(original.authority, 'host')
    mismatch(original.authority, 'host')

    const saved = original.authority.exportState()
    expect(saved.resolving).toBe(true)
    const restoredSnapshots: GameSnapshot[] = []
    const restored = new GameAuthority({
      onSnapshot: (snapshot) => restoredSnapshots.push(snapshot),
      mismatchDelayMs: 1_000,
      random: () => 0.5,
    })
    restored.restoreState(saved)
    restored.addPlayer({ id: 'host', name: 'Ana', isHost: true, connected: true })

    let snapshot = restored.getSnapshot()
    expect(snapshot.status).toBe('playing')
    expect(snapshot.resolving).toBe(false)
    expect(snapshot.flippedCardIds).toEqual([])
    expect(snapshot.cards.filter((card) => card.faceUp && !card.matchedBy)).toHaveLength(0)
    expect(snapshot.players.find((player) => player.id === 'host')?.pairs).toBe(1)
    expect(snapshot.players.find((player) => player.id === 'bea')).toMatchObject({
      connected: false,
      pairs: 0,
    })
    expect(snapshot.turnPlayerId).toBe('host')

    // The guest reconnect restores the seat without duplicates or lost pairs.
    restored.addPlayer({ id: 'bea', name: 'Bea', isHost: false, connected: true })
    snapshot = restored.getSnapshot()
    expect(snapshot.players.map((player) => player.id)).toEqual(['host', 'bea'])
    expect(snapshot.players.find((player) => player.id === 'bea')?.connected).toBe(true)

    // New versions keep increasing past the restored one.
    const before = snapshot.version
    expect(restored.flip('host', matchNextCardId(restored))).toEqual({ ok: true })
    expect(restored.getSnapshot().version).toBeGreaterThan(before)
    expect(restoredSnapshots.length).toBeGreaterThan(0)
  })

  it('restores a single face-up card and keeps the turn on the host', () => {
    const original = setup([{ id: 'bea', name: 'Bea' }])
    original.authority.startGame('easy')
    const firstCard = original.authority.exportState().cards[0]!
    original.authority.flip('host', firstCard.id)

    const restored = new GameAuthority({ onSnapshot: () => undefined, random: () => 0.5 })
    restored.restoreState(original.authority.exportState())
    const snapshot = restored.getSnapshot()
    expect(snapshot.flippedCardIds).toEqual([firstCard.id])
    expect(snapshot.cards.find((card) => card.id === firstCard.id)).toMatchObject({
      faceUp: true,
      art: firstCard.art,
    })
    expect(snapshot.turnPlayerId).toBe('host')
  })

  it('discards corrupt saved boards instead of crashing', () => {
    const original = setup()
    original.authority.startGame('easy')
    const saved = original.authority.exportState()
    const restored = new GameAuthority({ onSnapshot: () => undefined })
    restored.restoreState({ ...saved, cards: [] })
    expect(restored.getSnapshot().status).toBe('lobby')
    expect(restored.getSnapshot().cards).toEqual([])
  })

  it('returns to the lobby without disconnected guests and starts a clean rematch', () => {
    const { authority, snapshots } = setup([
      { id: 'bea', name: 'Bea' },
      { id: 'cami', name: 'Cami' },
    ])
    authority.startGame('easy')
    matchNextPair(authority, 'host')
    authority.setConnected('cami', false)
    authority.backToLobby()

    let snapshot = latest(snapshots)
    expect(snapshot.status).toBe('lobby')
    expect(snapshot.cards).toEqual([])
    expect(snapshot.turnPlayerId).toBeNull()
    expect(snapshot.players.map((player) => player.id)).toEqual(['host', 'bea'])
    expect(snapshot.players.every((player) => player.pairs === 0)).toBe(true)

    authority.rematch('normal')
    snapshot = latest(snapshots)
    expect(snapshot.status).toBe('playing')
    expect(snapshot.difficulty).toBe('normal')
    expect(snapshot.cards).toHaveLength(16)
    expect(snapshot.turnPlayerId).toBe('host')
  })

  it('returns a returning player to the first turn when nobody was connected', () => {
    const { authority, snapshots } = setup([{ id: 'bea', name: 'Bea' }])
    authority.startGame('easy')
    authority.setConnected('host', false)
    expect(latest(snapshots).turnPlayerId).toBe('bea')
    authority.setConnected('bea', false)
    expect(latest(snapshots).turnPlayerId).toBeNull()

    authority.addPlayer({ id: 'bea', name: 'Bea', isHost: false, connected: true })
    const snapshot = latest(snapshots)
    expect(snapshot.turnPlayerId).toBe('bea')
    expect(snapshot.lastEvent).toMatchObject({ type: 'turn', playerId: 'bea' })
  })
})

/** First face-down, unmatched card id; used to attempt a flip in any state. */
function matchNextCardId(authority: GameAuthority): string {
  const card = authority
    .exportState()
    .cards.find((entry) => !entry.matchedBy && !entry.faceUp)
  if (!card) throw new Error('No face-down card available')
  return card.id
}
