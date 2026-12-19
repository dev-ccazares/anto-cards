import Peer, { type DataConnection } from 'peerjs'
import type { GameSnapshot } from '../../types/game'
import {
  makeMessage,
  parseMessage,
  type MessagePayloads,
  type MessageType,
} from '../../types/protocol'
import { generateUuid, roomPeerId } from '../../utils/ids'
import { Emitter } from './emitter'
import { Heartbeat } from './heartbeat'
import { createPeerOptions } from './peerOptions'
import { reconnectDelay } from './reconnect'

export type ClientStatus =
  | 'idle'
  | 'connecting'
  | 'reconnecting'
  | 'connected'
  | 'offline'
  | 'rejected'
  | 'closed'

export interface ClientServiceConfig {
  roomId: string
  playerId: string
  token: string
  name: string
}

export type ClientEvent =
  | { type: 'status'; status: ClientStatus; detail?: string }
  | {
      type: 'welcome'
      roomId: string
      hostName: string
      you: { playerId: string; name: string }
      snapshot: GameSnapshot
      resumed: boolean
    }
  | { type: 'state'; snapshot: GameSnapshot }
  | { type: 'rejected'; reason: string; message: string }
  | { type: 'closed'; reason: string }
  | { type: 'error'; code: string; message: string }

const CONNECT_TIMEOUT_MS = 18_000
const HEARTBEAT_TIMEOUT_MS = 15_000

class ClientService {
  private readonly emitter = new Emitter<ClientEvent>()
  private config: ClientServiceConfig | null = null
  private peer: Peer | null = null
  private conn: DataConnection | null = null
  private heartbeat: Heartbeat | null = null
  private status: ClientStatus = 'idle'
  private started = false
  private generation = 0
  private attempts = 0
  private connectInFlight = false
  private welcomeReceived = false
  private lastMessageAt = 0
  private hostName = 'Anfitrión'
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private connectTimer: ReturnType<typeof setTimeout> | null = null
  private readonly boundOnline = () => this.handleOnline()
  private readonly boundOffline = () => this.handleOffline()
  private readonly boundVisibility = () => this.handleVisibility()
  private readonly boundPageShow = () => this.handleVisibility()

  on(listener: (event: ClientEvent) => void): () => void {
    return this.emitter.on(listener)
  }

  getStatus(): ClientStatus {
    return this.status
  }

  getHostName(): string {
    return this.hostName
  }

  getLastMessageAt(): number {
    return this.lastMessageAt
  }

  start(config: ClientServiceConfig): void {
    if (
      this.started &&
      this.config?.roomId === config.roomId &&
      this.config.playerId === config.playerId &&
      this.config.token === config.token
    ) {
      this.config = { ...this.config, name: config.name }
      return
    }
    if (this.started) this.stop()
    this.config = { ...config }
    this.started = true
    this.attempts = 0
    this.hostName = 'Anfitrión'
    this.addListeners()
    this.connect()
  }

  stop(): void {
    this.started = false
    this.generation += 1
    this.clearTimers()
    this.removeListeners()
    this.closeConnection()
    this.destroyPeer()
    this.config = null
    this.attempts = 0
    this.connectInFlight = false
    this.welcomeReceived = false
    this.setStatus('idle')
  }

  manualReconnect(): void {
    if (!this.started) return
    this.attempts = 0
    this.clearTimers()
    this.closeConnection()
    this.destroyPeer()
    this.connectInFlight = false
    this.welcomeReceived = false
    this.setStatus('reconnecting', 'Reconectando…')
    this.connect()
  }

  /** Called when returning to the app after iOS suspended it. */
  checkNow(): void {
    if (!this.started) return
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.handleOffline()
      return
    }
    if (this.status === 'connected') {
      if (Date.now() - this.lastMessageAt > HEARTBEAT_TIMEOUT_MS) {
        this.manualReconnect()
      } else {
        this.requestStateSync()
      }
      return
    }
    if (this.status !== 'connecting') {
      this.attempts = 0
      this.connect()
    }
  }

  flip(cardId: string): boolean {
    if (this.status !== 'connected') return false
    return this.send('FLIP', { cardId })
  }

  requestStateSync(): boolean {
    return this.send('STATE_SYNC', {})
  }

  private addListeners(): void {
    if (typeof window === 'undefined') return
    window.addEventListener('online', this.boundOnline)
    window.addEventListener('offline', this.boundOffline)
    window.addEventListener('pageshow', this.boundPageShow)
    document.addEventListener('visibilitychange', this.boundVisibility)
  }

  private removeListeners(): void {
    if (typeof window === 'undefined') return
    window.removeEventListener('online', this.boundOnline)
    window.removeEventListener('offline', this.boundOffline)
    window.removeEventListener('pageshow', this.boundPageShow)
    document.removeEventListener('visibilitychange', this.boundVisibility)
  }

  private connect(): void {
    if (!this.started || !this.config) return
    if (this.connectInFlight || this.status === 'connecting') return
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.handleOffline()
      return
    }

    this.clearReconnectTimer()
    this.clearConnectTimer()
    this.connectInFlight = true
    this.welcomeReceived = false
    const generation = ++this.generation
    this.setStatus(this.attempts > 0 ? 'reconnecting' : 'connecting', 'Conectando…')

    this.connectTimer = setTimeout(() => {
      if (generation !== this.generation || this.welcomeReceived) return
      this.failAttempt('La sala no respondió. Reintentando…')
    }, CONNECT_TIMEOUT_MS)

    this.ensurePeer(generation)
  }

  private ensurePeer(generation: number): void {
    if (!this.started) return
    if (this.peer && !this.peer.destroyed && !this.peer.disconnected) {
      if (this.peer.open) this.openDataConnection(generation)
      return
    }

    this.destroyPeer()
    let peer: Peer
    try {
      peer = new Peer(createPeerOptions())
    } catch (error) {
      this.failAttempt(error instanceof Error ? error.message : 'No se pudo iniciar la conexión.')
      return
    }
    this.peer = peer

    peer.on('open', () => {
      if (generation !== this.generation || this.peer !== peer) return
      this.openDataConnection(generation)
    })

    peer.on('disconnected', () => {
      if (generation !== this.generation || this.peer !== peer) return
      if (this.status === 'connected' && this.conn?.open) {
        setTimeout(() => {
          if (generation !== this.generation || this.peer !== peer || peer.destroyed) return
          try {
            peer.reconnect()
          } catch {
            this.failAttempt('Señalización interrumpida.')
          }
        }, 1_500)
        return
      }
      this.failAttempt('Señalización interrumpida.')
    })

    peer.on('close', () => {
      if (generation !== this.generation || this.peer !== peer) return
      this.failAttempt('Conexión cerrada.')
    })

    peer.on('error', (error: unknown) => {
      if (generation !== this.generation || this.peer !== peer) return
      this.handlePeerError(error)
    })
  }

  private openDataConnection(generation: number): void {
    if (!this.peer?.open || !this.config) return
    if (generation !== this.generation) return
    if (this.conn && !this.conn.open) this.closeConnection()
    if (this.conn?.open) return

    let conn: DataConnection
    try {
      conn = this.peer.connect(roomPeerId(this.config.roomId), { reliable: true })
    } catch {
      this.failAttempt('No se pudo abrir el canal con la sala.')
      return
    }
    this.conn = conn

    conn.on('open', () => {
      if (generation !== this.generation || this.conn !== conn) return
      this.onChannelOpen()
    })
    conn.on('data', (raw: unknown) => {
      if (this.conn !== conn) return
      this.handleData(raw)
    })
    conn.on('close', () => {
      if (this.conn !== conn) return
      this.onChannelClosed()
    })
    conn.on('error', () => {
      if (this.conn !== conn) return
      this.onChannelClosed()
    })

    if (conn.open) this.onChannelOpen()
  }

  private onChannelOpen(): void {
    if (!this.conn?.open) return
    this.startHeartbeat()
    if (!this.sendHello()) {
      this.failAttempt('No se pudo saludar a la sala.')
    }
  }

  private startHeartbeat(): void {
    this.heartbeat?.stop()
    this.heartbeat = new Heartbeat({
      onPing: () => {
        this.send('PING', { nonce: generateUuid() })
      },
      onTimeout: () => {
        this.emitter.emit({
          type: 'error',
          code: 'heartbeat_timeout',
          message: 'La sala dejó de responder.',
        })
        this.failAttempt('La sala dejó de responder.')
      },
    })
    this.heartbeat.start()
  }

  private sendHello(): boolean {
    if (!this.config) return false
    return this.send('HELLO', {
      roomId: this.config.roomId,
      playerId: this.config.playerId,
      token: this.config.token,
      name: this.config.name,
    })
  }

  private handleData(raw: unknown): void {
    const message = parseMessage(raw)
    const config = this.config
    if (!message || !config) return
    if (
      !this.welcomeReceived &&
      !['WELCOME', 'SESSION_REJECTED', 'ROOM_CLOSED', 'PING', 'PONG', 'ERROR'].includes(
        message.type,
      )
    ) {
      return
    }
    this.lastMessageAt = Date.now()
    this.heartbeat?.touch()

    switch (message.type) {
      case 'WELCOME': {
        if (
          message.payload.roomId !== config.roomId ||
          message.payload.you.playerId !== config.playerId
        ) {
          return
        }
        this.welcomeReceived = true
        this.connectInFlight = false
        this.attempts = 0
        this.clearConnectTimer()
        this.hostName = message.payload.hostName
        this.config = { ...config, name: message.payload.you.name }
        this.setStatus('connected')
        this.emitter.emit({
          type: 'welcome',
          roomId: message.payload.roomId,
          hostName: message.payload.hostName,
          you: message.payload.you,
          snapshot: message.payload.snapshot,
          resumed: message.payload.resumed,
        })
        return
      }
      case 'GAME_STATE': {
        this.emitter.emit({ type: 'state', snapshot: message.payload.snapshot })
        return
      }
      case 'ROOM_CLOSED': {
        this.shutdown('closed', () => {
          this.emitter.emit({ type: 'closed', reason: message.payload.reason })
        })
        return
      }
      case 'SESSION_REJECTED': {
        this.shutdown('rejected', () => {
          this.emitter.emit({
            type: 'rejected',
            reason: message.payload.reason,
            message: message.payload.message,
          })
        })
        return
      }
      case 'PING': {
        this.send('PONG', { nonce: message.payload.nonce })
        return
      }
      case 'PONG':
        return
      case 'ERROR': {
        if (message.payload.code === 'replaced') {
          this.shutdown('rejected', () => {
            this.emitter.emit({
              type: 'rejected',
              reason: 'replaced',
              message: message.payload.message,
            })
          })
          return
        }
        this.emitter.emit({
          type: 'error',
          code: message.payload.code,
          message: message.payload.message,
        })
        return
      }
      default:
        return
    }
  }

  /** Stops reconnecting and delivers the final event to the UI. */
  private shutdown(
    status: 'closed' | 'rejected',
    after: () => void,
  ): void {
    this.started = false
    this.generation += 1
    this.clearTimers()
    this.removeListeners()
    this.closeConnection()
    this.destroyPeer()
    this.connectInFlight = false
    this.welcomeReceived = false
    this.setStatus(status)
    after()
  }

  private onChannelClosed(): void {
    if (this.status === 'rejected' || this.status === 'closed' || !this.started) return
    this.heartbeat?.stop()
    this.heartbeat = null
    this.conn = null
    this.failAttempt('Conexión perdida. Reintentando…')
  }

  private handlePeerError(error: unknown): void {
    const type =
      typeof error === 'object' && error !== null && 'type' in error
        ? String((error as { type?: unknown }).type)
        : 'unknown'
    if (type === 'peer-unavailable') {
      this.emitter.emit({
        type: 'error',
        code: 'room_unavailable',
        message: 'No encontramos la sala. Reintentando…',
      })
      this.failAttempt('La sala no está disponible.')
      return
    }
    if (type === 'unavailable-id') {
      this.destroyPeer()
      this.failAttempt('Reintentando conexión…')
      return
    }
    this.failAttempt('No se pudo conectar con la sala.')
  }

  private failAttempt(detail: string): void {
    if (!this.started || this.status === 'rejected' || this.status === 'closed') return
    this.connectInFlight = false
    this.welcomeReceived = false
    this.clearConnectTimer()
    this.heartbeat?.stop()
    this.heartbeat = null
    this.closeConnection()
    this.destroyPeer()

    const offline = typeof navigator !== 'undefined' && navigator.onLine === false
    if (offline) {
      this.setStatus('offline', 'Sin internet')
      return
    }

    this.attempts += 1
    this.setStatus('reconnecting', detail)
    this.scheduleReconnect(reconnectDelay(this.attempts))
  }

  private scheduleReconnect(delay: number): void {
    this.clearReconnectTimer()
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      this.connect()
    }, delay)
  }

  private handleOnline(): void {
    if (!this.started) return
    if (this.status === 'rejected' || this.status === 'closed') return
    this.attempts = 0
    this.clearTimers()
    this.connectInFlight = false
    this.closeConnection()
    this.destroyPeer()
    // Leave the "connecting" state first so a fresh attempt can start even
    // when the browser fires `online` while an earlier attempt was in flight.
    this.setStatus('reconnecting', 'Conectando…')
    this.connect()
  }

  private handleOffline(): void {
    if (!this.started) return
    this.clearTimers()
    this.connectInFlight = false
    this.welcomeReceived = false
    this.closeConnection()
    this.destroyPeer()
    this.setStatus('offline', 'Sin internet')
  }

  private handleVisibility(): void {
    if (!this.started) return
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
    this.checkNow()
  }

  private send<T extends MessageType>(type: T, payload: MessagePayloads[T]): boolean {
    if (!this.conn?.open) return false
    try {
      this.conn.send(makeMessage(type, payload))
      return true
    } catch {
      return false
    }
  }

  private setStatus(status: ClientStatus, detail?: string): void {
    this.status = status
    this.emitter.emit({ type: 'status', status, detail })
  }

  private clearConnectTimer(): void {
    if (!this.connectTimer) return
    clearTimeout(this.connectTimer)
    this.connectTimer = null
  }

  private clearReconnectTimer(): void {
    if (!this.reconnectTimer) return
    clearTimeout(this.reconnectTimer)
    this.reconnectTimer = null
  }

  private clearTimers(): void {
    this.clearConnectTimer()
    this.clearReconnectTimer()
    this.heartbeat?.stop()
    this.heartbeat = null
  }

  private closeConnection(): void {
    const conn = this.conn
    this.conn = null
    if (!conn) return
    try {
      conn.close()
    } catch {
      // Ignore already closed sockets.
    }
  }

  private destroyPeer(): void {
    this.heartbeat?.stop()
    this.heartbeat = null
    this.closeConnection()
    const peer = this.peer
    this.peer = null
    if (!peer) return
    try {
      peer.destroy()
    } catch {
      // Ignore teardown errors.
    }
  }
}

export const clientService = new ClientService()
