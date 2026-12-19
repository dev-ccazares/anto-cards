import { useEffect, useState } from 'react'
import { Download, Share, X } from 'lucide-react'
import { Button } from './Button'
import { STORAGE_KEYS, readString, writeString } from '../utils/localStore'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone
  return window.matchMedia('(display-mode: standalone)').matches || iosStandalone === true
}

function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  return /iPad|iPhone|iPod/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)
}

export function InstallCard() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(() => readString(STORAGE_KEYS.installDismissed) === 'true')
  const [installed, setInstalled] = useState(isStandalone)

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as InstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setPromptEvent(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed || dismissed) return null
  const showIos = isIosSafari()
  if (!promptEvent && !showIos) return null

  const dismiss = () => {
    setDismissed(true)
    writeString(STORAGE_KEYS.installDismissed, 'true')
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl items-center gap-2.5 rounded-3xl border-2 border-white bg-white/70 p-3 text-left shadow-[0_5px_0_var(--color-shade)] sm:gap-3 sm:p-4">
      <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-lilac text-[#5b3f8a]">
        {showIos ? <Share size={24} /> : <Download size={24} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-extrabold text-ink">Lleva Anto Cards contigo</p>
        <p className="text-sm font-bold text-ink-soft">
          {showIos
            ? 'En Safari: toca Compartir y luego “Añadir a pantalla de inicio”.'
            : 'Instálala para jugar como una app, incluso sin internet.'}
        </p>
      </div>
      {promptEvent && (
        <Button
          size="sm"
          variant="green"
          icon={<Download size={18} />}
          onClick={() => {
            void promptEvent.prompt().then(() => {
              void promptEvent.userChoice.then((choice) => {
                if (choice.outcome === 'accepted') setInstalled(true)
                else dismiss()
              })
            })
          }}
        >
          Instalar
        </Button>
      )}
      <button
        type="button"
        onClick={dismiss}
        aria-label="Ocultar instalación"
        className="grid size-10 shrink-0 place-items-center rounded-xl text-ink-soft hover:bg-cream"
      >
        <X size={20} />
      </button>
    </div>
  )
}
