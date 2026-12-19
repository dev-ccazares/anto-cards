import { useState } from 'react'
import { getHostRoom, getRoomBinding } from '../services/storage/identity'
import { useAppStore } from '../stores/appStore'
import { useGameStore } from '../stores/gameStore'
import { readRoomParam } from '../utils/ids'

let bootstrapped = false

/**
 * Restores the screen from durable state before the first render:
 * - a `?room=` link resumes the host room or a bound guest,
 * - a new device opens the join form with the code filled,
 * - a previous host session reloads straight into its room.
 */
function restoreScreen(): boolean {
  if (bootstrapped) return true
  bootstrapped = true

  const room = readRoomParam()
  const hostRoom = getHostRoom()
  const binding = getRoomBinding()
  const app = useAppStore.getState()
  const game = useGameStore.getState()

  if (room && hostRoom?.roomId === room) {
    game.setMode('host')
    game.setRoom({ roomId: room, playerId: hostRoom.playerId })
    app.setScreen('host')
  } else if (room && binding?.roomId === room) {
    game.setMode('guest')
    game.setRoom({ roomId: room, playerId: binding.playerId })
    app.setScreen('guest')
  } else if (room) {
    app.setScreen('join')
  } else if (hostRoom) {
    game.setMode('host')
    game.setRoom({ roomId: hostRoom.roomId, playerId: hostRoom.playerId })
    app.setScreen('host')
  } else {
    app.setScreen('home')
  }

  return true
}

/** Runs the one-time restore lazily before the first screen renders. */
export function useBootstrap(): boolean {
  const [ready] = useState(restoreScreen)
  return ready
}
