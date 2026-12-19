import { beforeEach, describe, expect, it } from 'vitest'
import { GameAuthority } from '../../game/engine'
import { STORAGE_KEYS } from '../../utils/localStore'
import {
  clearHostGame,
  clearHostRoom,
  clearRoomBinding,
  getHostRoom,
  getOrCreatePlayerIdentity,
  getRoomBinding,
  loadHostGame,
  loadSoloStats,
  readPlayerName,
  saveHostGame,
  saveHostRoom,
  savePlayerName,
  saveRoomBinding,
  saveSoloResult,
} from './identity'
import type { PersistedGameState } from '../../types/game'

beforeEach(() => {
  window.localStorage.clear()
})

function sampleAuthority() {
  const authority = new GameAuthority({ onSnapshot: () => undefined, random: () => 0.5 })
  authority.addPlayer({ id: 'host', name: 'Ana', isHost: true, connected: true })
  authority.addPlayer({ id: 'bea', name: 'Bea', isHost: false, connected: true })
  return authority
}

describe('player identity and name', () => {
  it('creates an identity once and reuses it on later reads', () => {
    const first = getOrCreatePlayerIdentity()
    expect(first.id).toBeTruthy()
    expect(first.token).toMatch(/^[0-9a-f]{64}$/)
    expect(getOrCreatePlayerIdentity()).toEqual(first)
  })

  it('recovers when only part of the identity was saved', () => {
    window.localStorage.setItem(STORAGE_KEYS.playerId, 'saved-player-id')
    const identity = getOrCreatePlayerIdentity()
    expect(identity.id).toBe('saved-player-id')
    expect(identity.token).toBeTruthy()

    window.localStorage.clear()
    window.localStorage.setItem(STORAGE_KEYS.playerToken, 'saved-token')
    const second = getOrCreatePlayerIdentity()
    expect(second.token).toBe('saved-token')
    expect(second.id).toBeTruthy()
  })

  it('trims saved names and limits them to 40 characters', () => {
    expect(readPlayerName()).toBe('')
    savePlayerName('  Bea  ')
    expect(readPlayerName()).toBe('Bea')
    savePlayerName('x'.repeat(60))
    expect(readPlayerName()).toHaveLength(40)
  })
})

describe('room bindings and host room', () => {
  it('saves, reads and clears the guest binding', () => {
    expect(getRoomBinding()).toBeNull()
    const binding = {
      roomId: 'A7K2M9',
      playerId: 'p1',
      token: 't1',
      name: 'Bea',
      role: 'guest' as const,
    }
    saveRoomBinding(binding)
    expect(getRoomBinding()).toEqual(binding)
    clearRoomBinding()
    expect(getRoomBinding()).toBeNull()
  })

  it('rejects malformed bindings and host rooms', () => {
    window.localStorage.setItem(STORAGE_KEYS.roomBinding, '{broken')
    expect(getRoomBinding()).toBeNull()
    window.localStorage.setItem(STORAGE_KEYS.roomBinding, JSON.stringify({ roomId: 'A7K2M9' }))
    expect(getRoomBinding()).toBeNull()
    window.localStorage.setItem(
      STORAGE_KEYS.roomBinding,
      JSON.stringify({ roomId: 'A7K2M9', playerId: 'p', token: 't', name: 'B', role: 'other' }),
    )
    expect(getRoomBinding()).toBeNull()

    window.localStorage.setItem(STORAGE_KEYS.hostRoom, JSON.stringify({ roomId: 7 }))
    expect(getHostRoom()).toBeNull()
  })

  it('saves, reads and clears the host room', () => {
    expect(getHostRoom()).toBeNull()
    const host = { roomId: 'A7K2M9', playerId: 'p1', token: 't1', name: 'Ana' }
    saveHostRoom(host)
    expect(getHostRoom()).toEqual(host)
    clearHostRoom()
    expect(getHostRoom()).toBeNull()
  })
})

describe('host game persistence', () => {
  it('round-trips a playing game only for the matching room', () => {
    const authority = sampleAuthority()
    authority.startGame('easy')
    const state = authority.exportState()

    expect(loadHostGame('A7K2M9')).toBeNull()
    saveHostGame('A7K2M9', state)
    expect(loadHostGame('A7K2M9')).toEqual(state)
    expect(loadHostGame('ZZZZZZ')).toBeNull()

    clearHostGame()
    expect(loadHostGame('A7K2M9')).toBeNull()
  })

  it('accepts a lobby snapshot and rejects corrupt saved boards', () => {
    const authority = sampleAuthority()
    saveHostGame('A7K2M9', authority.exportState())
    expect(loadHostGame('A7K2M9')?.status).toBe('lobby')

    const playing = sampleAuthority()
    playing.startGame('easy')
    const valid = playing.exportState()
    saveHostGame('A7K2M9', { ...valid, cards: valid.cards.slice(1) })
    expect(loadHostGame('A7K2M9')).toBeNull()

    saveHostGame('A7K2M9', { ...valid, cards: [] })
    expect(loadHostGame('A7K2M9')).toBeNull()

    // A lobby must not carry a board.
    saveHostGame('A7K2M9', { ...authority.exportState(), cards: valid.cards })
    expect(loadHostGame('A7K2M9')).toBeNull()

    // Difficulty and deck size must agree.
    saveHostGame('A7K2M9', { ...valid, difficulty: 'normal' })
    expect(loadHostGame('A7K2M9')).toBeNull()

    // Unknown artwork or colors are rejected.
    saveHostGame('A7K2M9', {
      ...valid,
      cards: valid.cards.map((card, index) =>
        index === 0 ? { ...card, art: 'dragon' } : card,
      ),
    } as unknown as PersistedGameState)
    expect(loadHostGame('A7K2M9')).toBeNull()
    saveHostGame('A7K2M9', {
      ...valid,
      players: valid.players.map((player, index) =>
        index === 0 ? { ...player, color: 'neon' } : player,
      ),
    } as unknown as PersistedGameState)
    expect(loadHostGame('A7K2M9')).toBeNull()

    window.localStorage.setItem(STORAGE_KEYS.hostGame, '{broken')
    expect(loadHostGame('A7K2M9')).toBeNull()
  })
})

describe('solo stats', () => {
  it('starts with empty stats per difficulty', () => {
    expect(loadSoloStats()).toEqual({
      easy: { plays: 0, bestMisses: null, bestTimeMs: null },
      normal: { plays: 0, bestMisses: null, bestTimeMs: null },
      hard: { plays: 0, bestMisses: null, bestTimeMs: null },
    })
  })

  it('counts plays and keeps the best misses and time for each difficulty', () => {
    saveSoloResult('easy', { misses: 4, timeMs: 30_000 })
    saveSoloResult('easy', { misses: 2, timeMs: 45_000 })
    saveSoloResult('easy', { misses: 5, timeMs: 25_000 })
    const stats = saveSoloResult('hard', { misses: 1, timeMs: 90_000 })

    expect(stats.easy).toEqual({ plays: 3, bestMisses: 2, bestTimeMs: 25_000 })
    expect(stats.hard).toEqual({ plays: 1, bestMisses: 1, bestTimeMs: 90_000 })
    expect(stats.normal).toEqual({ plays: 0, bestMisses: null, bestTimeMs: null })
  })

  it('normalizes corrupt saved stats instead of crashing', () => {
    window.localStorage.setItem(
      STORAGE_KEYS.soloStats,
      JSON.stringify({
        easy: { plays: -3, bestMisses: 'many', bestTimeMs: 12.9 },
        normal: { plays: 2.8, bestMisses: 3.4, bestTimeMs: -10 },
        hard: 'nope',
      }),
    )
    expect(loadSoloStats()).toEqual({
      easy: { plays: 0, bestMisses: null, bestTimeMs: 12 },
      normal: { plays: 2, bestMisses: 3, bestTimeMs: 0 },
      hard: { plays: 0, bestMisses: null, bestTimeMs: null },
    })

    window.localStorage.setItem(STORAGE_KEYS.soloStats, 'not json')
    expect(loadSoloStats().easy.plays).toBe(0)
  })
})
