import { Volume2, VolumeX } from 'lucide-react'
import { useAppStore } from '../stores/appStore'
import { Button } from './Button'

export function SoundButton({ compact = false }: { compact?: boolean }) {
  const soundEnabled = useAppStore((state) => state.soundEnabled)
  const toggleSound = useAppStore((state) => state.toggleSound)

  return (
    <Button
      variant="soft"
      size={compact ? 'sm' : 'md'}
      onClick={toggleSound}
      aria-pressed={soundEnabled}
      aria-label={soundEnabled ? 'Silenciar sonidos y voz' : 'Activar sonidos y voz'}
      title={soundEnabled ? 'Silenciar' : 'Activar sonido'}
      className="shrink-0"
      icon={soundEnabled ? <Volume2 size={compact ? 20 : 24} /> : <VolumeX size={compact ? 20 : 24} />}
    >
      {!compact && <span className="hidden sm:inline">{soundEnabled ? 'Sonido' : 'Silencio'}</span>}
    </Button>
  )
}
