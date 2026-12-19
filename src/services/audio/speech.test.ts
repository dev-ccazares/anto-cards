import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Safari only allows the first speechSynthesis.speak() from a user gesture.
 * These tests lock the priming, interrupt and recovery behaviour that makes
 * automatic messages work after the first tap.
 */
class FakeUtterance {
  text: string
  lang = ''
  rate = 1
  pitch = 1
  volume = 1
  onend: (() => void) | null = null
  onerror: (() => void) | null = null

  constructor(text: string) {
    this.text = text
  }
}

function createSynth() {
  const spoken: FakeUtterance[] = []
  return {
    spoken,
    paused: true,
    speaking: false,
    pending: false,
    speak: vi.fn((utterance: FakeUtterance) => {
      spoken.push(utterance)
    }),
    cancel: vi.fn(),
    resume: vi.fn(),
    getVoices: vi.fn(() => []),
  }
}

let synth: ReturnType<typeof createSynth>
let speechService: typeof import('./speech').speechService

beforeEach(async () => {
  vi.useFakeTimers()
  vi.resetModules()
  synth = createSynth()
  Object.defineProperty(globalThis.window, 'speechSynthesis', {
    configurable: true,
    value: synth,
  })
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
  speechService = (await import('./speech')).speechService
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  Reflect.deleteProperty(globalThis.window, 'speechSynthesis')
})

describe('speech service', () => {
  it('stays silent until the first user gesture', () => {
    speechService.speak('Hola Anto')
    expect(synth.speak).not.toHaveBeenCalled()
  })

  it('speaks the message that arrived before the gesture inside unlock', () => {
    speechService.speak('¡Bienvenido a Anto Cards!')
    expect(synth.speak).not.toHaveBeenCalled()

    speechService.unlock()
    expect(synth.resume).toHaveBeenCalled()
    expect(synth.spoken).toHaveLength(1)
    expect(synth.spoken[0]?.text).toBe('¡Bienvenido a Anto Cards!')
    expect(synth.spoken[0]?.lang).toBe('es')
  })

  it('primes Safari with a silent utterance inside unlock', () => {
    speechService.unlock()
    expect(synth.resume).toHaveBeenCalled()
    expect(synth.getVoices).toHaveBeenCalled()
    expect(synth.spoken).toHaveLength(1)
    expect(synth.spoken[0]?.text).toBe('Hola')
    expect(synth.spoken[0]?.volume).toBe(0)

    // The primer finishes before real messages start.
    synth.spoken[0]?.onend?.()
    speechService.speak('Hola Anto')
    expect(synth.spoken[1]?.text).toBe('Hola Anto')
    expect(synth.spoken[1]?.lang).toBe('es')
  })

  it('releases speech when the primer never reports the end', () => {
    speechService.unlock()
    synth.spoken.length = 0

    speechService.speak('Hola')
    expect(synth.spoken).toHaveLength(0)

    vi.advanceTimersByTime(1_600)
    expect(synth.spoken.map((item) => item.text)).toEqual(['Hola'])
  })

  it('queues messages and speaks them one at a time', () => {
    speechService.unlock()
    synth.spoken[0]?.onend?.()
    synth.spoken.length = 0

    speechService.speak('Uno')
    speechService.speak('Dos')
    expect(synth.spoken.map((item) => item.text)).toEqual(['Uno'])

    synth.spoken[0]?.onend?.()
    expect(synth.spoken.map((item) => item.text)).toEqual(['Uno', 'Dos'])
  })

  it('waits a tick after cancelling before speaking the replacement', () => {
    speechService.unlock()
    synth.spoken[0]?.onend?.()
    synth.spoken.length = 0

    speechService.speak('Primero')
    speechService.speak('Segundo', { interrupt: true })
    expect(synth.cancel).toHaveBeenCalled()
    expect(synth.spoken.map((item) => item.text)).toEqual(['Primero'])

    vi.advanceTimersByTime(100)
    expect(synth.spoken.map((item) => item.text)).toEqual(['Primero', 'Segundo'])
  })

  it('recovers the queue when the engine never reports the end', () => {
    speechService.unlock()
    synth.spoken[0]?.onend?.()
    synth.spoken.length = 0

    speechService.speak('Uno')
    speechService.speak('Dos')
    vi.advanceTimersByTime(20_000)

    expect(synth.spoken.map((item) => item.text)).toContain('Dos')
  })
})
