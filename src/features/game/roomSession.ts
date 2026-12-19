import { clientService } from '../../services/connection/clientService'
import { hostService } from '../../services/connection/hostService'
import { SOLO_PLAYER_ID } from '../../services/soloService'
import {
  clearHostGame,
  clearHostRoom,
  clearRoomBinding,
  getOrCreatePlayerIdentity,
  getRoomBinding,
  saveHostRoom,
  saveRoomBinding,
  type HostRoom,
} from '../../services/storage/identity'
import { useAppStore } from '../../stores/appStore'
import { useGameStore } from '../../stores/gameStore'
import { clearRoomParam, generateToken, randomRoomCode, setRoomParam } from '../../utils/ids'

export function normalizePlayerName(raw: string): string {
  return raw.trim().slice(0, 40) || 'Amiguito'
}

/** Starts a local single-device game. No network is involved. */
export function enterSolo(): void {
  const game = useGameStore.getState()
  game.reset()
  game.setMode('solo')
  game.setRoom({ roomId: 'solo', playerId: SOLO_PLAYER_ID })
  useAppStore.getState().setScreen('solo')
}

/** Creates a fresh room owned by this device and opens the host screen. */
export function createHostRoom(): HostRoom {
  const playerId = getOrCreatePlayerIdentity().id
  const roomId = randomRoomCode()
  const name = normalizePlayerName(useAppStore.getState().playerName)
  const token = generateToken()
  const host: HostRoom = { roomId, playerId, token, name }

  clearHostGame()
  saveHostRoom(host)
  saveRoomBinding({ roomId, playerId, token, name, role: 'host' })
  setRoomParam(roomId)

  const game = useGameStore.getState()
  game.reset()
  game.setMode('host')
  game.setRoom({ roomId, playerId })
  game.setHostName(name)
  useAppStore.getState().setScreen('host')
  return host
}

/**
 * Binds this device as a guest of `roomId`. Re-entering the same room reuses
 * the saved player ID and token, so the host restores the previous seat,
 * pairs and connection.
 */
export function joinRoom(roomId: string, rawName: string): void {
  const identity = getOrCreatePlayerIdentity()
  const existing = getRoomBinding()
  const sameRoom = existing?.roomId === roomId
  const playerId = sameRoom && existing ? existing.playerId : identity.id
  const token = sameRoom && existing ? existing.token : generateToken()
  const name = normalizePlayerName(rawName)

  saveRoomBinding({ roomId, playerId, token, name, role: 'guest' })
  // This device can only own one seat at a time: forget any previous hosted room.
  clearHostRoom()
  clearHostGame()
  setRoomParam(roomId)

  const game = useGameStore.getState()
  game.reset()
  game.setMode('guest')
  game.setRoom({ roomId, playerId })
  game.setStatus('connecting')
  useAppStore.getState().setScreen('guest')
}

/** Stops hosting and forgets the room, its saved game and URL parameter. */
export function leaveHostRoom(): void {
  hostService.stop()
  clearHostRoom()
  clearHostGame()
  clearRoomBinding()
  clearRoomParam()
  useGameStore.getState().reset()
  useAppStore.getState().setScreen('home')
}

/** Closes the room for every guest and returns home. */
export function closeHostRoom(): void {
  hostService.closeRoom('El anfitrión cerró la sala.')
  leaveHostRoom()
}

/**
 * Leaves the guest screen. The room binding is kept by default so rejoining
 * with the same link or code restores the seat and its pairs.
 */
export function leaveGuestRoom(options?: { keepBinding?: boolean }): void {
  clientService.stop()
  if (options?.keepBinding === false) clearRoomBinding()
  clearRoomParam()
  useGameStore.getState().reset()
  useAppStore.getState().setScreen('home')
}
