import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, Camera, DoorOpen, Link2, QrCode } from 'lucide-react'
import { AppFooter } from '../../components/AppFooter'
import { BrandMark } from '../../components/Brand'
import { Button } from '../../components/Button'
import { SoundButton } from '../../components/SoundButton'
import { joinRoom } from '../game/roomSession'
import { QrScanner } from './QrScanner'
import { speechService } from '../../services/audio/speech'
import { unlockAudio } from '../../services/audio/sounds'
import { readPlayerName } from '../../services/storage/identity'
import { useAppStore } from '../../stores/appStore'
import { clearRoomParam, normalizeRoomCode, parseRoomCodeInput, readRoomParam } from '../../utils/ids'

export function JoinScreen() {
  const setScreen = useAppStore((state) => state.setScreen)
  // The shared link already fills the room code; the child only writes a name.
  const [linkedCode] = useState(() => readRoomParam())
  const [code, setCode] = useState(linkedCode ?? '')
  const [name, setName] = useState(() => readPlayerName())
  const [error, setError] = useState<string | null>(null)
  const [scannerOpen, setScannerOpen] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (linkedCode) nameRef.current?.focus()
  }, [linkedCode])

  const goHome = () => {
    clearRoomParam()
    setScreen('home')
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const roomId = parseRoomCodeInput(code)
    if (!roomId) {
      setError('Escribe el código de 6 letras y números de la sala.')
      return
    }
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Escribe tu nombre para que tus amigos sepan de quién es el turno.')
      nameRef.current?.focus()
      return
    }
    setError(null)
    unlockAudio()
    speechService.unlock()
    useAppStore.getState().setPlayerName(trimmedName)
    joinRoom(roomId, trimmedName)
  }

  return (
    <main className="app-screen safe-top safe-bottom mx-auto flex min-h-svh w-full max-w-2xl flex-col items-center px-3 pt-2 sm:px-5 sm:pt-4">
      <header className="flex w-full items-center justify-between gap-2">
        <Button
          variant="soft"
          size="sm"
          onClick={goHome}
          icon={<ArrowLeft size={20} />}
          className="min-h-12 shrink-0 px-2.5"
        >
          Inicio
        </Button>
        <div className="flex items-center gap-2">
          <BrandMark size="sm" />
          <div className="text-left">
            <p className="text-xl font-black leading-none text-berry">Anto Cards</p>
            <p className="text-xs font-extrabold text-ink-soft">Unirme a una sala</p>
          </div>
        </div>
        <SoundButton compact />
      </header>

      <form
        onSubmit={submit}
        className="mt-3 w-full rounded-[2rem] border-4 border-white bg-white/85 p-3 shadow-[0_8px_0_var(--color-shade)] sm:mt-5 sm:p-6"
      >
        <h1 className="text-balance text-center text-2xl font-black text-berry sm:text-3xl">
          {linkedCode ? '¡Hola! ¿Cómo te llamas?' : 'Entra a la sala'}
        </h1>
        <p className="mt-1 text-balance text-center text-sm font-bold text-ink-soft">
          {linkedCode
            ? 'Ya encontramos la sala. Revisa tu nombre y toca el botón para entrar.'
            : 'Pide a tu amigo el código de 6 caracteres o escanea su QR.'}
        </p>

        <label htmlFor="join-code" className="mt-4 block text-sm font-black text-ink-soft">
          Código de la sala
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="join-code"
            value={code}
            onChange={(event) => setCode(normalizeRoomCode(event.target.value))}
            onPaste={(event) => {
              const text = event.clipboardData.getData('text')
              const parsed = parseRoomCodeInput(text)
              if (parsed) {
                event.preventDefault()
                setCode(parsed)
              }
            }}
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            inputMode="text"
            placeholder="A7K2M9"
            className="min-h-16 min-w-0 flex-1 rounded-2xl border-2 border-blush-deep bg-cream px-3 py-2 text-center text-3xl font-black uppercase tracking-[0.3em] text-berry outline-none placeholder:text-blush-deep focus:border-focus"
          />
          <Button
            variant="lilac"
            size="lg"
            onClick={() => setScannerOpen(true)}
            aria-label="Escanear código QR"
            className="shrink-0"
            icon={<QrCode size={26} />}
          >
            <span className="hidden sm:inline">QR</span>
          </Button>
        </div>

        <div className="mt-3">
          <label htmlFor="join-name" className="block text-sm font-black text-ink-soft">
            Tu nombre
          </label>
          <input
            id="join-name"
            ref={nameRef}
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, 40))}
            maxLength={40}
            placeholder="Escribe tu nombre"
            autoComplete="given-name"
            autoCapitalize="words"
            className="mt-1 min-h-14 w-full rounded-2xl border-2 border-blush-deep bg-cream px-3 py-2 text-lg font-extrabold outline-none placeholder:text-ink-soft/50 focus:border-focus"
          />
          <p className="mt-2 text-center text-xs font-bold text-ink-soft">
            Con este nombre aparecerás en el tablero y en la puntuación.
          </p>
        </div>

        {error && (
          <p
            className="mt-3 rounded-2xl bg-[#ffe1e1] px-3 py-2 text-center text-sm font-black text-[#8a2f2f]"
            aria-live="polite"
          >
            {error}
          </p>
        )}

        <div className="mt-4 grid gap-2">
          <Button type="submit" variant="green" size="lg" block icon={<DoorOpen size={22} />}>
            ¡Entrar a la sala!
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="soft"
              block
              onClick={() => setScannerOpen(true)}
              icon={<Camera size={20} />}
            >
              Escanear QR
            </Button>
            <Button variant="ghost" block onClick={goHome} icon={<ArrowLeft size={20} />}>
              Volver
            </Button>
          </div>
        </div>

        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs font-bold text-ink-soft">
          <Link2 size={14} className="shrink-0" aria-hidden="true" />
          {linkedCode
            ? 'El enlace ya llenó el código de la sala.'
            : 'También puedes abrir el enlace que te compartan: el código se llena solo.'}
        </p>
      </form>

      <AppFooter className="mt-4" />

      <QrScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onResult={(roomId) => {
          setCode(roomId)
          setError(null)
          setScannerOpen(false)
        }}
      />
    </main>
  )
}
