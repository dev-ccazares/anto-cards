import type { PeerOptions } from 'peerjs'

/**
 * Public STUN servers are enough for most home/mobile networks. TURN is
 * optional and must be supplied at build time through public environment
 * variables. No private credentials belong in this repository.
 */
export function buildIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ]

  const turnUrl = import.meta.env.VITE_TURN_URL?.trim()
  if (turnUrl) {
    const turn: RTCIceServer = { urls: turnUrl }
    const username = import.meta.env.VITE_TURN_USERNAME?.trim()
    const credential = import.meta.env.VITE_TURN_CREDENTIAL?.trim()
    if (username) turn.username = username
    if (credential) turn.credential = credential
    servers.push(turn)
  }

  return servers
}

export function createPeerOptions(): PeerOptions {
  return {
    debug: 0,
    config: {
      iceServers: buildIceServers(),
      iceCandidatePoolSize: 4,
    },
  }
}
