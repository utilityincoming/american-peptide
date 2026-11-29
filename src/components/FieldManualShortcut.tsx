'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

const sequence = [
  'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
  'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a',
]

export default function FieldManualShortcut() {
  const router = useRouter()

  useEffect(() => {
    let recentKeys: string[] = []

    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented || event.repeat || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey ||
        (event.target instanceof HTMLElement &&
          (event.target.isContentEditable || event.target.closest('input, textarea, select, [role="textbox"]')))
      ) {
        recentKeys = []
        return
      }

      recentKeys = [...recentKeys, event.key.length === 1 ? event.key.toLowerCase() : event.key].slice(-sequence.length)
      if (sequence.every((key, index) => key === recentKeys[index])) {
        recentKeys = []
        if (window.location.pathname !== '/300') router.push('/300')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [router])

  return null
}
