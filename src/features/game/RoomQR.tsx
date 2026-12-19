import { useEffect, useState } from 'react'
import { CircleAlert, Copy, QrCode, Share2 } from 'lucide-react'
import { Button } from '../../components/Button'
import { CopyButton } from '../../components/CopyButton'
import { useToastStore } from '../../stores/toastStore'
import { roomUrl } from '../../utils/ids'
import { shareRoomLink } from '../../utils/share'

interface RoomQRProps {
  roomId: string
  className?: string
}

/**
 * Room code, QR and share actions. The QR is rendered lazily so the encoder
 * never weighs down the initial game bundle.
 */
export function RoomQR({ roomId, className }: RoomQRProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    // oxlint-disable-next-line react/set-state-in-effect
    setDataUrl(null)
    void (async () => {
      const { default: QRCode } = await import('qrcode')
      const url = await QRCode.toDataURL(roomUrl(roomId), {
        width: 720,
        margin: 1,
        errorCorrectionLevel: 'M',
        color: { dark: '#57364e', light: '#ffffff' },
      })
      if (!cancelled) setDataUrl(url)
    })().catch(() => {
      if (!cancelled) setDataUrl(null)
    })
    return () => {
      cancelled = true
    }
  }, [roomId])

  const share = async () => {
    const result = await shareRoomLink(roomId)
    const { showToast } = useToastStore.getState()
    if (result === 'shared') showToast('¡Invitación compartida!', <Share2 size={18} />)
    if (result === 'copied') showToast('Enlace copiado para compartir.', <Copy size={18} />)
    if (result === 'failed') {
      showToast('No se pudo compartir. Prueba con «Copiar enlace».', <CircleAlert size={18} />)
    }
  }

  return (
    <div className={className}>
      <div className="flex flex-col items-center gap-3 text-center">
        <p className="flex items-center gap-1.5 text-sm font-black text-ink-soft">
          <QrCode size={16} aria-hidden="true" />
          Escanea el QR o comparte el código
        </p>
        <div className="rounded-[1.75rem] border-4 border-blush bg-white p-3 shadow-[0_6px_0_var(--color-shade)]">
          {dataUrl ? (
            <img
              src={dataUrl}
              alt={`Código QR para unirse a la sala ${roomId}`}
              className="size-44 rounded-2xl sm:size-56"
            />
          ) : (
            <div className="grid size-44 place-items-center rounded-2xl bg-cream text-sm font-bold text-ink-soft sm:size-56">
              Preparando QR…
            </div>
          )}
        </div>
        <p
          className="rounded-2xl bg-butter px-4 py-1.5 text-3xl font-black tracking-[0.3em] text-berry sm:text-4xl"
          aria-label={`Código de la sala: ${roomId.split('').join(' ')}`}
        >
          {roomId}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <CopyButton
            text={roomId}
            successMessage="¡Código copiado!"
            errorMessage="No se pudo copiar. Dicta el código en voz alta."
          >
            Copiar código
          </CopyButton>
          <CopyButton
            text={roomUrl(roomId)}
            successMessage="¡Enlace copiado!"
            errorMessage="No se pudo copiar. Comparte el código."
          >
            Copiar enlace
          </CopyButton>
          <Button variant="green" size="sm" onClick={() => void share()} icon={<Share2 size={18} />}>
            Compartir
          </Button>
        </div>
      </div>
    </div>
  )
}
