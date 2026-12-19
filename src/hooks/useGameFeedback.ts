import { useEffect, useRef } from 'react'
import {
  playBell,
  playFanfare,
  playMiss,
  playPop,
  playSuccess,
} from '../services/audio/sounds'
import { speechService } from '../services/audio/speech'
import { useAppStore } from '../stores/appStore'
import { useGameStore } from '../stores/gameStore'
import {
  CARD_ART_LABELS,
  playerName,
  type GameSnapshot,
} from '../types/game'

const FRESH_EVENT_MS = 5_000

function finishSpeech(snapshot: GameSnapshot, solo: boolean): string {
  if (solo) {
    return `¡Lo lograste! Encontraste ${snapshot.totalPairs} parejas.`
  }
  const names = snapshot.winnerIds
    .map((id) => playerName(snapshot.players, id))
    .filter(Boolean)
  if (names.length === 0) return '¡Partida terminada!'
  if (names.length > 1) return `¡Empate entre ${names.join(' y ')}!`
  const winner = snapshot.players.find((player) => player.id === snapshot.winnerIds[0])
  const pairs = winner?.pairs ?? 0
  return `¡Ganó ${names[0]} con ${pairs} ${pairs === 1 ? 'pareja' : 'parejas'}!`
}

/**
 * Plays bells, pops and Spanish speech exactly once per game event. Events
 * that are stale when a screen opens (for example a snapshot received on
 * reconnect) are not replayed; the first fresh event after joining is.
 */
export function useGameFeedback(snapshot: GameSnapshot | null): void {
  const seenEventId = useRef<string | null>(null)
  const first = useRef(true)

  useEffect(() => {
    if (!snapshot) return
    const event = snapshot.lastEvent
    if (!event) return

    if (first.current) {
      first.current = false
      seenEventId.current = event.id
      if (Date.now() - event.at > FRESH_EVENT_MS) return
    } else {
      if (event.id === seenEventId.current) return
      seenEventId.current = event.id
    }

    const mode = useGameStore.getState().mode
    const meId = useGameStore.getState().playerId
    const solo = mode === 'solo'
    if (event.type === 'join' && event.playerId === meId) return
    if (!useAppStore.getState().soundEnabled) return

    const speak = (text: string, interrupt = false) =>
      speechService.speak(text, { interrupt })
    const nameOf = (id: string | null) =>
      id ? playerName(snapshot.players, id) : ''

    switch (event.type) {
      case 'start': {
        playBell()
        if (solo) {
          speak('¡A jugar! Encuentra todas las parejas.', true)
        } else {
          speak(`¡A jugar! Turno de ${nameOf(event.playerId)}.`, true)
        }
        break
      }
      case 'flip': {
        playPop()
        break
      }
      case 'match': {
        playSuccess()
        const label = CARD_ART_LABELS[event.art]
        if (event.playerId === meId) {
          speak(`¡Muy bien! Encontraste la pareja de ${label}.`, true)
        } else {
          speak(`¡${nameOf(event.playerId)} encontró la pareja de ${label}!`, true)
        }
        break
      }
      case 'miss': {
        playMiss()
        break
      }
      case 'turn': {
        playBell()
        if (event.playerId === meId) {
          speak(solo ? '¡Inténtalo otra vez!' : '¡Tu turno!', true)
        } else {
          speak(`Turno de ${nameOf(event.playerId)}.`, true)
        }
        break
      }
      case 'finish': {
        playFanfare()
        speak(finishSpeech(snapshot, solo), true)
        break
      }
      case 'join': {
        playBell()
        if (!solo) speak(`¡${event.name} se unió a la sala!`, true)
        break
      }
      case 'leave': {
        if (!solo) speak(`${event.name} salió de la sala.`)
        break
      }
      case 'reset': {
        playBell()
        break
      }
      case 'difficulty':
        break
      default:
        break
    }
  }, [snapshot])
}
