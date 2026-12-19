import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '../../components/Button'
import { ConnectionBadge } from '../../components/ConnectionBadge'
import { SoundButton } from '../../components/SoundButton'
import type { ConnectionInfo } from './connectionState'

interface GameTopBarProps {
  title: string
  subtitle?: string
  onLeave: () => void
  leaveLabel?: string
  connection?: ConnectionInfo
  children?: ReactNode
}

/** Shared top bar for solo, host and guest screens. */
export function GameTopBar({
  title,
  subtitle,
  onLeave,
  leaveLabel = 'Salir',
  connection,
  children,
}: GameTopBarProps) {
  return (
    <header className="flex w-full items-center gap-2">
      <Button
        variant="soft"
        size="sm"
        onClick={onLeave}
        icon={<ArrowLeft size={20} />}
        className="min-h-12 shrink-0 px-2.5"
      >
        {leaveLabel}
      </Button>
      <div className="min-w-0 flex-1 text-center">
        <p className="truncate text-lg font-black leading-tight text-berry sm:text-xl">{title}</p>
        {subtitle && (
          <p className="truncate text-xs font-extrabold text-ink-soft sm:text-sm">{subtitle}</p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {connection && (
          <ConnectionBadge
            tone={connection.tone}
            label={connection.label}
            className="shrink-0"
          />
        )}
        {children}
        <SoundButton compact />
      </div>
    </header>
  )
}
