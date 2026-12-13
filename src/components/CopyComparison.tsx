'use client'

import { useState } from 'react'

export default function CopyComparison({ href, subject = 'comparison' }: { href: string; subject?: string }) {
  const [copied, setCopied] = useState(false)
  const [manual, setManual] = useState('')

  async function copy() {
    const url = new URL(href, window.location.origin).href
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setManual('')
    } catch {
      setCopied(false)
      setManual(url)
    }
  }

  return (
    <>
      <button className="min-h-11 hover:underline" aria-live="polite" onClick={copy}>
        {copied ? 'Link copied' : 'Copy link'}
      </button>
      {manual && (
        <label className="w-full text-ink" role="status">
          Select and copy this {subject} link
          <input readOnly value={manual} onFocus={event => event.target.select()}
            className="mt-1 block min-h-11 w-full rounded-sm border border-hairline-strong bg-panel px-3 text-base" />
        </label>
      )}
    </>
  )
}
