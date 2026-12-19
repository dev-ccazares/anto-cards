import Peer, { type DataConnection } from 'peerjs'
import { GameAuthority } from '../../game/engine'
import type { Difficulty, GameSnapshot } from '../../types/game'
import {
  makeMessage,
  parseMessage,
  type HelloPayload,
  type MessagePayloads,
  type MessageType,
} from '../../types/protocol'
import { generateUuid, roomPeerId } from '../../utils/ids'
import { clearHostGame, loadHostGame, saveHostGame } from '../storage/identity'
import { Emitter } from './emitter'
import { Heartbeat } from './heartbeat'
import { createPeerOptions } from './peerOptions'
import { reconnectDelay } from './reconnect'

export type HostStatus = 'idle' | 'connecting' | 'online' | 'offline' | 'error'

export interface HostServiceConfig {
  roomId: string
  hostPlayerId: string
  hostName: string
  difficulty: Difficulty
  /** Restore the persisted host game after a reload. Defaults to true. */
  restore?: boolean
}

export type HostEvent =
  | { type: 'status'; status: HostStatus; detail?: string }
  | { type: 'state'; snapshot: GameSnapshot }
  | { type: 'error'; code: string; message: string }
  | { type: 'room-closed'; reason: string }

interface HostConnection {
  connectionId: string
  conn: DataConnection
  authenticated: boolean
  playerId: string | null
  name: string | null
  connectedAt: number
  heartbeat: Heartbeat
  closed: boolean
}

const NETWORK_ERROR_TYPES = new Set([
  'network',
  'server-error',
  'socket-error',
  'socket-closed',
  'ssl-unavailable',
])

const ID_RETRY_DELAYS_MS = [2_000, 4_000, 8_000]

function sanitizeName(name: string): string {
  return name.trim().slice(0, 40) || 'Amiguito'
}

class HostService {
  private readonly emitter = new Emitter<HostEvent>()
  private config: HostServiceConfig | null = null
  private authority: GameAuthority | null = null
  private peer: Peer | null = null
  private status: HostStatus = 'idle'
  private connections = new Map<string, HostConnection>()
  private tokens = new Map<string, string>()
  private started = false
  private stopping = false
  private generation = 0
  private retryTimer: ReturnType<typeof setTimeout> | null = null
  private retryAttempt = 0
  private idRetryAttempt = 0
  private readonly boundOnline = () => this.retryNow()
  private readonly boundOffline = () => {
    if (this.status !== 'offline') this.setStatus('offline', 'Sin internet')
  }
  private readonly boundVisibility = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      if (this.status !== 'online') this.retryNow()
    }
  }

  on(listener: (event: HostEvent) => void): () => void {
    return this.emitter.on(listener)
  }

  getStatus(): HostStatus {
    return this.status
  }

  isOnline(): boolean {
    return this.status === 'online' && this.peer?.open === true
  }

  getSnapshot(): GameSnapshot | null {
    return this.authority?.getSnapshot() ?? null
  }

  getRoomId(): string | null {
    return this.config?.roomId ?? null
  }

  start(config: HostServiceConfig): void {
    if (
      this.started &&
      this.config?.roomId === config.roomId &&
      this.config.hostPlayerId === config.hostPlayerId
    ) {
      this.config = { ...this.config, ...config }
      this.authority?.renamePlayer(config.hostPlayerId, sanitizeName(config.hostName))
      if (this.authority?.getSnapshot().status === 'lobby') {
        this.authority.setDifficulty(config.difficulty)
      }
      return
    }
    if (this.started) this.stop()
    this.config = { ...config, hostName: sanitizeName(config.hostName) }
    this.started = true
    this.stopping = false
    this.tokens.clear()
    this.status = 'connecting'
    this.emitter.emit({ type: 'status', status: 'connecting' })

    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.boundOnline)
      window.addEventListener('offline', this.boundOffline)
      window.addEventListener('pageshow', this.boundVisibility)
      document.addEventListener('visibilitychange', this.boundVisibility)
    }

    this.createAuthority(this.config)
    this.createPeer()
  }

  stop(): void {
    if (!this.started && !this.config) return
    this.stopping = true
    this.started = false
    this.generation += 1
    this.clearRetryTimer()
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.boundOnline)
      window.removeEventListener('offline', this.boundOffline)
      window.removeEventListener('pageshow', this.boundVisibility)
      document.removeEventListener('visibilitychange', this.boundVisibility)
    }
    for (const connection of Array.from(this.connections.values())) {
      this.cleanupConnection(connection, true)
    }
    this.connections.clear()
    this.destroyPeer(false)
    this.authority?.dispose()
    this.authority = null
    this.config = null
    this.tokens.clear()
    this.retryAttempt = 0
    this.idRetryAttempt = 0
    this.stopping = false
    this.setStatus('idle')
  }

  /** Ends the room for every guest and discards its saved game. */
  closeRoom(reason = 'El anfitrión cerró la sala.'): void {
    if (!this.started) return
    for (const connection of this.connections.values()) {
      if (connection.authenticated) {
        this.send(connection, 'ROOM_CLOSED', { reason })
      }
    }
    clearHostGame()
    this.emitter.emit({ type: 'room-closed', reason })
    this.stop()
  }

  retryNow(): void {
    if (!this.started) return
    this.clearRetryTimer()
    this.retryAttempt = 0
    this.idRetryAttempt = 0
    this.destroyPeer(true)
    this.setStatus('connecting')
    this.createPeer()
  }

  startGame(difficulty?: Difficulty): boolean {
    if (!this.authority) return false
    const next = difficulty ?? this.authority.getSnapshot().difficulty
    if (this.config) this.config.difficulty = next
    return this.authority.startGame(next)
  }

  rematch(difficulty?: Difficulty): boolean {
    if (!this.authority) return false
    const next = difficulty ?? this.authority.getSnapshot().difficulty
    if (this.config) this.config.difficulty = next
    return this.authority.rematch(next)
  }

  backToLobby(): void {
    this.authority?.backToLobby()
  }

  setDifficulty(difficulty: Difficulty): void {
    if (this.config) this.config.difficulty = difficulty
    this.authority?.setDifficulty(difficulty)
  }

  flip(cardId: string): boolean {
    if (!this.config || !this.authority) return false
    return this.authority.flip(this.config.hostPlayerId, cardId).ok
  }

  renameHost(name: string): void {
    if (!this.config) return
    const clean = sanitizeName(name)
    this.config.hostName = clean
    this.authority?.renamePlayer(this.config.hostPlayerId, clean)
  }

  private createAuthority(config: HostServiceConfig): void {
    this.authority?.dispose()
    const authority = new GameAuthority({
      onSnapshot: (snapshot) => this.handleSnapshot(snapshot),
    })
    this.authority = authority

    const saved = config.restore === false ? null : loadHostGame(config.roomId)
    const savedHost = saved?.players.find((player) => player.isHost)
    const canRestore = Boolean(
      saved &&
        (savedHost ? savedHost.id === config.hostPlayerId : saved.players.length === 0),
    )

    if (saved && canRestore) {
      authority.restoreState(saved)
      if (saved.status === 'lobby') {
        for (const player of [...saved.players]) {
          if (!player.isHost) authority.removePlayer(player.id)
        }
      }
    }

    authority.addPlayer({
      id: config.hostPlayerId,
      name: config.hostName,
      isHost: true,
      connected: true,
    })

    if (authority.getSnapshot().status === 'lobby') {
      authority.setDifficulty(config.difficulty)
    }
  }

  private handleSnapshot(snapshot: GameSnapshot): void {
    if (this.stopping) return
    if (this.config && this.authority) {
      saveHostGame(this.config.roomId, this.authority.exportState())
    }
    this.emitter.emit({ type: 'state', snapshot })
    this.broadcastSnapshot()
  }

  private broadcastSnapshot(): void {
    const snapshot = this.authority?.getSnapshot()
    if (!snapshot) return
    for (const connection of this.connections.values()) {
      if (connection.authenticated) this.send(connection, 'GAME_STATE', { snapshot })
    }
  }

  private createPeer(): void {
    if (!this.started || !this.config) return
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.setStatus('offline', 'Sin internet')
      return
    }
    this.destroyPeer(true)
    const generation = ++this.generation
    const config = this.config
    this.setStatus('connecting')
    let peer: Peer
    try {
      peer = new Peer(roomPeerId(config.roomId), createPeerOptions())
    } catch (error) {
      this.setStatus('error', error instanceof Error ? error.message : 'No se pudo abrir la sala')
      this.scheduleRetry()
      return
    }
    this.peer = peer

    peer.on('open', () => {
      if (generation !== this.generation || this.peer !== peer) return
      this.retryAttempt = 0
      this.idRetryAttempt = 0
      this.setStatus('online')
      this.broadcastSnapshot()
    })

    peer.on('connection', (connection) => {
      if (generation !== this.generation || this.peer !== peer) {
        connection.close()
        return
      }
      this.handleConnection(connection)
    })

    peer.on('disconnected', () => {
      if (generation !== this.generation || this.peer !== peer) return
      this.setStatus('offline', 'Señalización interrumpida')
      setTimeout(() => {
        if (generation !== this.generation || this.peer !== peer || peer.destroyed) return
        try {
          peer.reconnect()
        } catch {
          this.scheduleRetry()
        }
      }, 1_500)
    })

    peer.on('close', () => {
      if (generation !== this.generation || this.peer !== peer) return
      this.setStatus('offline', 'Conexión cerrada')
      this.scheduleRetry()
    })

    peer.on('error', (error: unknown) => {
      if (generation !== this.generation || this.peer !== peer) return
      this.handlePeerError(error)
    })
  }

  private handlePeerError(error: unknown): void {
    const type =
      typeof error === 'object' && error !== null && 'type' in error
        ? String((error as { type?: unknown }).type)
        : 'unknown'

    if (type === 'unavailable-id') {
      this.destroyPeer(true)
      if (this.idRetryAttempt < ID_RETRY_DELAYS_MS.length) {
        const delay = ID_RETRY_DELAYS_MS[this.idRetryAttempt] ?? 8_000
        this.idRetryAttempt += 1
        this.setStatus('connecting', 'El código está ocupado; reintentando')
        this.emitter.emit({
          type: 'error',
          code: 'id_busy',
          message: 'El código de sala está ocupado un momento. Reintentando…',
        })
        this.retryTimer = setTimeout(() => {
          this.retryTimer = null
          this.createPeer()
        }, delay)
        return
      }
      this.setStatus('error', 'El código de sala no está disponible')
      this.emitter.emit({
        type: 'error',
        code: 'id_unavailable',
        message: 'El código de sala está ocupado. Vuelve a crear la sala.',
      })
      return
    }

    if (NETWORK_ERROR_TYPES.has(type)) {
      this.destroyPeer(true)
      this.setStatus('offline', 'Sin conexión con la señalización')
      this.emitter.emit({
        type: 'error',
        code: 'network',
        message: 'La sala perdió la conexión. Reintentando automáticamente…',
      })
      this.scheduleRetry()
      return
    }

    this.emitter.emit({
      type: 'error',
      code: type,
      message: 'No se pudo mantener la conexión de la sala.',
    })
    this.destroyPeer(true)
    this.setStatus('error', 'Error de conexión')
    this.scheduleRetry()
  }

  private scheduleRetry(): void {
    if (!this.started || this.retryTimer) return
    this.retryAttempt += 1
    const delay = reconnectDelay(this.retryAttempt)
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null
      this.createPeer()
    }, delay)
  }

  private clearRetryTimer(): void {
    if (!this.retryTimer) return
    clearTimeout(this.retryTimer)
    this.retryTimer = null
  }

  private destroyPeer(disconnectPlayers: boolean): void {
    for (const connection of Array.from(this.connections.values())) {
      this.cleanupConnection(connection, true, disconnectPlayers)
    }
    this.connections.clear()
    const peer = this.peer
    this.peer = null
    if (!peer) return
    try {
      peer.destroy()
    } catch {
      // Ignore teardown errors.
    }
  }

  private setStatus(status: HostStatus, detail?: string): void {
    this.status = status
    this.emitter.emit({ type: 'status', status, detail })
  }

  private handleConnection(conn: DataConnection): void {
    const connectionId = conn.connectionId || generateUuid()
    const connection: HostConnection = {
      connectionId,
      conn,
      authenticated: false,
      playerId: null,
      name: null,
      connectedAt: Date.now(),
      closed: false,
      heartbeat: new Heartbeat({
        onPing: () => {
          if (conn.open) this.send(connection, 'PING', { nonce: generateUuid() })
        },
        onTimeout: () => {
          this.cleanupConnection(connection, true)
        },
      }),
    }
    this.connections.set(connectionId, connection)

    const startHeartbeat = () => {
      if (connection.closed) return
      connection.heartbeat.start()
    }

    conn.on('open', startHeartbeat)
    if (conn.open) startHeartbeat()

    conn.on('data', (raw: unknown) => {
      void this.handleData(connection, raw)
    })
    conn.on('close', () => {
      this.cleanupConnection(connection, false)
    })
    conn.on('error', () => {
      this.cleanupConnection(connection, true)
    })
  }

  private async handleData(connection: HostConnection, raw: unknown): Promise<void> {
    if (connection.closed) return
    const message = parseMessage(raw)
    if (!message) {
      this.send(connection, 'ERROR', {
        code: 'invalid_message',
        message: 'Mensaje no válido.',
      })
      return
    }
    connection.heartbeat.touch()

    switch (message.type) {
      case 'HELLO':
        this.handleHello(connection, message.payload)
        return
      case 'FLIP': {
        if (!connection.authenticated || !connection.playerId) {
          this.send(connection, 'ERROR', {
            code: 'not_authenticated',
            message: 'Primero debes entrar a la sala.',
          })
          return
        }
        const result = this.authority?.flip(connection.playerId, message.payload.cardId)
        if (result && !result.ok) {
          this.send(connection, 'ERROR', { code: result.code, message: result.message })
        }
        return
      }
      case 'STATE_SYNC': {
        if (!connection.authenticated) return
        const snapshot = this.authority?.getSnapshot()
        if (snapshot) this.send(connection, 'GAME_STATE', { snapshot })
        return
      }
      case 'PING':
        this.send(connection, 'PONG', { nonce: message.payload.nonce })
        return
      case 'PONG':
        return
      default:
        return
    }
  }

  private handleHello(connection: HostConnection, payload: HelloPayload): void {
    if (!this.config || !this.authority || connection.authenticated) return
    if (payload.roomId !== this.config.roomId) {
      this.send(connection, 'SESSION_REJECTED', {
        reason: 'room_mismatch',
        message: 'Este código no pertenece a la sala.',
      })
      this.closeSoon(connection)
      return
    }

    const knownToken = this.tokens.get(payload.playerId)
    if (knownToken && knownToken !== payload.token) {
      this.send(connection, 'SESSION_REJECTED', {
        reason: 'invalid_session',
        message: 'No pudimos reconocer tu lugar en la sala.',
      })
      this.closeSoon(connection)
      return
    }

    const name = sanitizeName(payload.name)
    const snapshot = this.authority.getSnapshot()
    const existing = snapshot.players.some((player) => player.id === payload.playerId)

    connection.authenticated = true
    connection.playerId = payload.playerId
    connection.name = name
    this.tokens.set(payload.playerId, payload.token)

    // A reconnecting player replaces the previous connection instead of
    // creating duplicates or losing their score.
    for (const other of Array.from(this.connections.values())) {
      if (
        other !== connection &&
        other.authenticated &&
        other.playerId === payload.playerId
      ) {
        this.send(other, 'ERROR', {
          code: 'replaced',
          message: 'Tu lugar se abrió en otro dispositivo.',
        })
        this.cleanupConnection(other, true)
      }
    }

    this.authority.addPlayer({
      id: payload.playerId,
      name,
      isHost: false,
      connected: true,
    })

    this.send(connection, 'WELCOME', {
      roomId: this.config.roomId,
      hostName: this.config.hostName,
      you: { playerId: payload.playerId, name },
      snapshot: this.authority.getSnapshot(),
      resumed: existing,
    })
  }

  private findConnectionForPlayer(playerId: string): HostConnection | null {
    for (const connection of this.connections.values()) {
      if (connection.authenticated && connection.playerId === playerId) return connection
    }
    return null
  }

  private send<T extends MessageType>(
    connection: HostConnection,
    type: T,
    payload: MessagePayloads[T],
  ): boolean {
    if (connection.closed || !connection.conn.open) return false
    try {
      connection.conn.send(makeMessage(type, payload))
      return true
    } catch {
      return false
    }
  }

  private closeSoon(connection: HostConnection): void {
    setTimeout(() => this.cleanupConnection(connection, true), 200)
  }

  private cleanupConnection(
    connection: HostConnection,
    closeSocket: boolean,
    disconnectPlayer = true,
  ): void {
    if (connection.closed) return
    connection.closed = true
    connection.heartbeat.stop()
    this.connections.delete(connection.connectionId)

    const playerId = connection.playerId
    if (disconnectPlayer && playerId && !this.findConnectionForPlayer(playerId)) {
      const authority = this.authority
      if (authority) {
        const snapshot = authority.getSnapshot()
        if (snapshot.status === 'lobby') {
          authority.removePlayer(playerId)
        } else {
          authority.setConnected(playerId, false)
        }
      }
    }

    if (closeSocket) {
      try {
        connection.conn.close()
      } catch {
        // Ignore already closed sockets.
      }
    }
  }
}

export const hostService = new HostService()
