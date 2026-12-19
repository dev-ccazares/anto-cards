import { describe, expect, it } from 'vitest'
import { GameAuthority } from '../game/engine'
import {
  PROTOCOL_VERSION,
  isGameSnapshot,
  makeMessage,
  parseMessage,
  type GameStatePayload,
} from './protocol'
import type { GameSnapshot } from './game'

function sampleSnapshot(): GameSnapshot {
  const authority = new GameAuthority({ onSnapshot: () => undefined, random: () => 0.5 })
  authority.addPlayer({ id: 'host', name: 'Ana', isHost: true, connected: true })
  authority.addPlayer({ id: 'bea', name: 'Bea', isHost: false, connected: true })
  authority.startGame('easy')
  const state = authority.exportState()
  const card = state.cards[0]!
  authority.flip('host', card.id)
  return authority.getSnapshot()
}

describe('protocol', () => {
  it('round-trips a versioned HELLO message as JSON', () => {
    const message = makeMessage('HELLO', {
      roomId: 'A7K2M9',
      playerId: 'player-1',
      token: 'secret-token',
      name: 'Ana',
    })
    expect(message.v).toBe(PROTOCOL_VERSION)
    expect(message.id).toBeTruthy()
    expect(message.ts).toBeGreaterThan(0)

    const parsed = parseMessage(JSON.stringify(message))
    expect(parsed).toEqual(message)
  })

  it('round-trips GAME_STATE snapshots emitted by the engine', () => {
    const snapshot = sampleSnapshot()
    expect(isGameSnapshot(snapshot)).toBe(true)

    const message = makeMessage('GAME_STATE', { snapshot })
    const parsed = parseMessage(JSON.stringify(message))
    if (!parsed) throw new Error('Expected a valid GAME_STATE message')
    expect(parsed.type).toBe('GAME_STATE')
    expect((parsed.payload as GameStatePayload).snapshot.cards).toEqual(snapshot.cards)

    // Hidden cards must not carry artwork in the public snapshot.
    const hidden = snapshot.cards.filter((card) => !card.faceUp && !card.matchedBy)
    expect(hidden.length).toBeGreaterThan(0)
    expect(hidden.every((card) => card.art === null)).toBe(true)
  })

  it('accepts WELCOME, FLIP, PING, PONG, STATE_SYNC and ROOM_CLOSED payloads', () => {
    const snapshot = sampleSnapshot()
    const messages = [
      makeMessage('WELCOME', {
        roomId: 'A7K2M9',
        hostName: 'Ana',
        you: { playerId: 'bea', name: 'Bea' },
        snapshot,
        resumed: true,
      }),
      makeMessage('FLIP', { cardId: 'bear-1' }),
      makeMessage('PING', { nonce: 'n-1' }),
      makeMessage('PONG', { nonce: 'n-1' }),
      makeMessage('STATE_SYNC', {}),
      makeMessage('STATE_SYNC', { reason: 'volvió a la app' }),
      makeMessage('ROOM_CLOSED', { reason: 'El anfitrión cerró la sala.' }),
      makeMessage('ERROR', { code: 'not_your_turn', message: 'Todavía no es tu turno.' }),
      makeMessage('SESSION_REJECTED', {
        reason: 'invalid_session',
        message: 'No pudimos reconocer tu lugar en la sala.',
      }),
    ]
    for (const message of messages) {
      expect(parseMessage(JSON.stringify(message))).toEqual(message)
      expect(parseMessage(message)).toEqual(message)
    }
  })

  it('rejects envelopes from other versions, malformed JSON and unknown types', () => {
    const message = makeMessage('PING', { nonce: 'n-1' })
    expect(parseMessage('{not json')).toBeNull()
    expect(parseMessage('null')).toBeNull()
    expect(parseMessage(42)).toBeNull()
    expect(parseMessage({ ...message, v: 2 })).toBeNull()
    expect(parseMessage({ ...message, type: 'SURPRISE' })).toBeNull()
    expect(parseMessage({ ...message, id: '' })).toBeNull()
    expect(parseMessage({ ...message, ts: 'now' })).toBeNull()
    expect(parseMessage({ ...message, payload: null })).toBeNull()
    expect(parseMessage({ ...message, payload: { nonce: '' } })).toBeNull()
    expect(parseMessage(JSON.stringify({ ...message, padding: 'x'.repeat(260_000) }))).toBeNull()
  })

  it('rejects FLIP and HELLO payloads with wrong shapes', () => {
    const flip = makeMessage('FLIP', { cardId: 'bear-1' })
    expect(parseMessage({ ...flip, payload: { cardId: 3 } })).toBeNull()
    expect(parseMessage({ ...flip, payload: {} })).toBeNull()

    const hello = makeMessage('HELLO', {
      roomId: 'A7K2M9',
      playerId: 'p1',
      token: 't1',
      name: 'Ana',
    })
    expect(parseMessage({ ...hello, payload: { ...hello.payload, roomId: '' } })).toBeNull()
    expect(parseMessage({ ...hello, payload: { ...hello.payload, name: 7 } })).toBeNull()
  })

  it('rejects snapshots with inconsistent difficulty, decks or players', () => {
    const snapshot = sampleSnapshot()
    expect(isGameSnapshot({ ...snapshot, totalPairs: 8 })).toBe(false)
    expect(isGameSnapshot({ ...snapshot, totalPairs: 6, difficulty: 'normal' })).toBe(false)
    expect(isGameSnapshot({ ...snapshot, status: 'unknown' })).toBe(false)
    expect(isGameSnapshot({ ...snapshot, cards: snapshot.cards.slice(1) })).toBe(false)
    expect(isGameSnapshot({ ...snapshot, flippedCardIds: ['a', 'b', 'c'] })).toBe(false)
    expect(
      isGameSnapshot({
        ...snapshot,
        cards: snapshot.cards.map((card, index) =>
          index === 0 ? { ...card, art: 'dragon' } : card,
        ),
      }),
    ).toBe(false)
    expect(
      isGameSnapshot({
        ...snapshot,
        players: snapshot.players.map((player, index) =>
          index === 0 ? { ...player, pairs: -1 } : player,
        ),
      }),
    ).toBe(false)
    expect(
      isGameSnapshot({
        ...snapshot,
        players: snapshot.players.map((player, index) =>
          index === 0 ? { ...player, color: 'neon' } : player,
        ),
      }),
    ).toBe(false)

    const lobby = { ...snapshot, status: 'lobby' as const, cards: [], turnPlayerId: null }
    expect(isGameSnapshot(lobby)).toBe(true)
    expect(isGameSnapshot({ ...lobby, cards: snapshot.cards })).toBe(false)
  })

  it('rejects SESSION_REJECTED with an unknown reason', () => {
    const rejected = makeMessage('SESSION_REJECTED', {
      reason: 'kicked',
      message: 'Tu lugar se abrió en otro dispositivo.',
    })
    expect(parseMessage(rejected)).toEqual(rejected)
    expect(parseMessage({ ...rejected, payload: { reason: 'because', message: 'x' } })).toBeNull()
  })
})
