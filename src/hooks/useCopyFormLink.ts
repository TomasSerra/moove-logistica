import { useState } from 'react'
import { toast } from 'sonner'

export function useCopyFormLink() {
  const [copiedLink, setCopiedLink] = useState<string | null>(null)

  const copyLink = async (uniqueLink: string) => {
    const url = `${window.location.origin}/form/${uniqueLink}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedLink(uniqueLink)
      toast.success('Link copiado')
      window.setTimeout(() => setCopiedLink(null), 2000)
    } catch {
      toast.error('No pudimos copiar el link', { description: url })
    }
  }

  return { copiedLink, copyLink }
}
