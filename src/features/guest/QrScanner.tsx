import { useEffect, useRef, useState } from 'react'
import { Keyboard, X } from 'lucide-react'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { parseRoomCodeInput } from '../../utils/ids'

interface QrScannerProps {
  open: boolean
  onClose: () => void
  onResult: (roomId: string) => void
}

/** Camera QR reader, loaded lazily so the decoder stays out of the main bundle. */
export function QrScanner({ open, onClose, onResult }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const resultRef = useRef(onResult)
  const closeRef = useRef(onClose)
  const [error, setError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    resultRef.current = onResult
    closeRef.current = onClose
  }, [onResult, onClose])

  useEffect(() => {
    if (!open) return
    // oxlint-disable-next-line react/set-state-in-effect
    setError(null)
    setStarting(true)
    let cancelled = false
    let stream: MediaStream | null = null
    let frame = 0
    let decodeQr: typeof import('jsqr').default | null = null

    const stop = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      if (stream) {
        for (const track of stream.getTracks()) track.stop()
        stream = null
      }
      const video = videoRef.current
      if (video) {
        video.pause()
        video.srcObject = null
      }
    }

    const scan = () => {
      if (cancelled) return
      const video = videoRef.current
      const canvas = canvasRef.current
      if (!video || !canvas || !decodeQr) return
      if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
        const width = Math.min(720, video.videoWidth)
        const height = Math.round((video.videoHeight / video.videoWidth) * width)
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d', { willReadFrequently: true })
        if (context) {
          context.drawImage(video, 0, 0, width, height)
          const image = context.getImageData(0, 0, width, height)
          const found = decodeQr(image.data, width, height, { inversionAttempts: 'dontInvert' })
          if (found?.data) {
            const roomId = parseRoomCodeInput(found.data)
            if (roomId) {
              stop()
              resultRef.current(roomId)
              closeRef.current()
              return
            }
          }
        }
      }
      frame = requestAnimationFrame(scan)
    }

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Este navegador no puede usar la cámara. Escribe el código de la sala.')
        setStarting(false)
        return
      }
      try {
        decodeQr = (await import('jsqr')).default
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (cancelled) {
          stop()
          return
        }
        const video = videoRef.current
        if (!video) return
        video.srcObject = stream
        await video.play()
        setStarting(false)
        frame = requestAnimationFrame(scan)
      } catch (caught) {
        const denied =
          caught instanceof DOMException &&
          (caught.name === 'NotAllowedError' || caught.name === 'SecurityError')
        setError(
          denied
            ? 'No diste permiso para usar la cámara. Puedes escribir el código de la sala.'
            : 'No pudimos abrir la cámara. Puedes escribir el código de la sala.',
        )
        setStarting(false)
      }
    }

    void start()
    return () => {
      cancelled = true
      stop()
    }
  }, [open])

  return (
    <Modal open={open} onClose={onClose} title="Escanear el QR de la sala" size="sm">
      <div className="text-center">
        <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-[1.75rem] border-4 border-blush bg-[#2b1c28]">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className="size-full object-cover"
            aria-label="Vista de la cámara para escanear el código QR"
          />
          <canvas ref={canvasRef} className="hidden" />
          {!error && (
            <div className="pointer-events-none absolute inset-8 rounded-2xl border-4 border-white/80 shadow-[0_0_0_999px_rgba(43,28,40,0.35)]">
              <div className="absolute inset-x-2 top-1/2 h-1 animate-pulse rounded-full bg-mint" />
            </div>
          )}
          {starting && !error && (
            <div className="absolute inset-0 grid place-items-center bg-[#2b1c28]/60 text-center text-sm font-black text-white">
              Abriendo la cámara…
            </div>
          )}
          {error && (
            <div className="absolute inset-0 grid place-items-center bg-[#2b1c28]/80 p-4 text-center text-sm font-black text-white">
              {error}
            </div>
          )}
        </div>
        <p className="mt-3 text-sm font-bold text-ink-soft">
          Apunta la cámara al QR que te compartió el anfitrión. La cámara se apaga al terminar.
        </p>
        <div className="mt-3 grid gap-2">
          <Button variant="soft" block onClick={onClose} icon={<Keyboard size={20} />}>
            Escribir el código
          </Button>
          <Button variant="ghost" block onClick={onClose} icon={<X size={20} />}>
            Cancelar
          </Button>
        </div>
      </div>
    </Modal>
  )
}
