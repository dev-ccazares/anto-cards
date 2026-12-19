import { CircleAlert, DoorClosed, DoorOpen, RefreshCw, Wifi, WifiOff, type LucideIcon } from 'lucide-react'
import { cn } from '../utils/cn'

export type ConnectionTone = 'online' | 'offline' | 'connecting' | 'closed' | 'error'

const toneClasses: Record<ConnectionTone, string> = {
  online: 'bg-mint text-[#236d48]',
  offline: 'bg-[#ffe1e1] text-[#8a2f2f]',
  connecting: 'bg-butter text-[#7a5a16]',
  closed: 'bg-lilac text-[#5b3f8a]',
  error: 'bg-[#ffd7d7] text-[#8a2f2f]',
}

const toneIcons: Record<ConnectionTone, LucideIcon> = {
  online: Wifi,
  offline: WifiOff,
  connecting: RefreshCw,
  closed: DoorClosed,
  error: CircleAlert,
}

interface ConnectionBadgeProps {
  tone: ConnectionTone
  label: string
  kind?: 'connection' | 'store'
  className?: string
}

export function ConnectionBadge({ tone, label, kind = 'connection', className }: ConnectionBadgeProps) {
  const Icon = kind === 'store' ? (tone === 'online' ? DoorOpen : DoorClosed) : toneIcons[tone]

  return (
    <span
      role="status"
      title={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-full p-2 text-xs font-extrabold sm:px-3 sm:py-1.5 sm:text-sm',
        toneClasses[tone],
        className,
      )}
    >
      <Icon
        size={16}
        strokeWidth={2.6}
        aria-hidden="true"
        className={cn('shrink-0', tone === 'connecting' && 'motion-safe:animate-spin')}
      />
      <span className="sr-only sm:not-sr-only">{label}</span>
    </span>
  )
}
