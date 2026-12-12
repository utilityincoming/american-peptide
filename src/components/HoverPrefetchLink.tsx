'use client'

import Link from 'next/link'
import { useState, type ComponentProps } from 'react'

// A next/link that prefetches on hover or focus instead of when it scrolls into
// view. Use it for long link lists (tool lists, footers, example chips): each
// viewport prefetch costs CDN requests, and most of those links are never
// clicked. A click still feels instant because hover or focus comes first.
export default function HoverPrefetchLink(props: ComponentProps<typeof Link>) {
  const [active, setActive] = useState(false)
  const { onMouseEnter, onFocus, onTouchStart } = props
  return (
    <Link
      {...props}
      prefetch={active ? null : false}
      onMouseEnter={(e) => { setActive(true); onMouseEnter?.(e) }}
      onFocus={(e) => { setActive(true); onFocus?.(e) }}
      onTouchStart={(e) => { setActive(true); onTouchStart?.(e) }}
    />
  )
}
