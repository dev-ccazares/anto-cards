import type { ReactNode } from 'react'
import { CircleAlert, Copy } from 'lucide-react'
import { useToastStore } from '../stores/toastStore'
import { copyText } from '../utils/share'
import { Button } from './Button'

interface CopyButtonProps {
  text: string
  successMessage: string
  errorMessage: string
  children: ReactNode
}

/** Every copy action reports its actual result through the shared, timed toast. */
export function CopyButton({ text, successMessage, errorMessage, children }: CopyButtonProps) {
  const copy = async () => {
    const ok = await copyText(text)
    useToastStore.getState().showToast(
      ok ? successMessage : errorMessage,
      ok ? <Copy size={18} /> : <CircleAlert size={18} />,
    )
  }

  return (
    <Button variant="soft" size="sm" onClick={copy} icon={<Copy size={16} />}>
      {children}
    </Button>
  )
}
