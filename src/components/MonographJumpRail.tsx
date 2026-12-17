'use client'

import { useEffect, useRef, useState } from 'react'

export default function MonographJumpRail({ sections, compact, inline, label = 'On this monograph', summary = 'All sections' }: {
  compact?: boolean
  /** A horizontal list with no positioning of its own, for a sticky bar the caller owns. */
  inline?: boolean
  label?: string
  summary?: string
  sections: { id: string; label: string }[]
}) {
  const list = useRef<HTMLUListElement>(null)
  const [active, setActive] = useState(sections[0]?.id)
  useEffect(() => {
    const nodes = sections.flatMap(({ id }) => document.getElementById(id) ?? [])
    let frame = 0
    const update = () => {
      const header = document.querySelector('header.site-shell')
      const line = Math.max(140, (header?.getBoundingClientRect().height ?? 64) + 72)
      const positions = nodes.map((node) => ({ id: node.id, top: node.getBoundingClientRect().top }))
      positions.sort((a, b) => a.top - b.top)
      setActive((positions.filter(({ top }) => top <= line).at(-1) ?? positions[0])?.id)
    }
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [sections])

  useEffect(() => {
    const rail = list.current
    const link = rail?.querySelector('[aria-current="location"]')
    if (!rail || !link || rail.scrollWidth <= rail.clientWidth) return
    const bounds = rail.getBoundingClientRect()
    const item = link.getBoundingClientRect()
    if (item.left < bounds.left) rail.scrollLeft += item.left - bounds.left
    else if (item.right > bounds.right) rail.scrollLeft += item.right - bounds.right
  }, [active])

  if (compact) {
    return (
      <nav aria-label={label} className="relative shrink-0">
        <details onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
        }} onKeyDown={event => {
          if (event.key !== 'Escape') return
          event.currentTarget.open = false
          event.currentTarget.querySelector('summary')?.focus()
        }}>
          <summary className="flex min-h-11 cursor-pointer items-center rounded-md border border-hairline-strong bg-wash px-3">{summary}</summary>
          <ul className="absolute right-0 top-full mt-1 max-h-[55dvh] w-72 max-w-[90vw] overflow-y-auto rounded-md border border-hairline bg-panel p-2 shadow-md">
            {sections.map(({ id, label }) => (
              <li key={id}>
                <a href={`#${id}`} aria-current={active === id ? 'location' : undefined}
                  onClick={event => event.currentTarget.closest('details')?.removeAttribute('open')}
                  className="flex min-h-11 items-center rounded-sm px-3 py-2.5 text-sm hover:bg-wash aria-[current=location]:font-semibold aria-[current=location]:text-accent">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </details>
      </nav>
    )
  }

  if (inline) {
    return (
      <nav aria-label={label} className="min-w-0">
        <ul ref={list} className="flex gap-1 overflow-x-auto">
          {sections.map(({ id, label: name }) => (
            <li key={id} className="shrink-0">
              <a href={`#${id}`} aria-current={active === id ? 'location' : undefined}
                className="flex min-h-11 items-center whitespace-nowrap border-b-2 border-transparent px-3 text-small text-ink-muted hover:text-ink aria-[current=location]:border-accent aria-[current=location]:font-semibold aria-[current=location]:text-accent">
                {name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    )
  }

  return (
    <nav aria-label={label}
      className="sticky top-16 z-20 min-w-0 self-start border-b border-hairline bg-surface py-2 lg:static lg:border-0 lg:bg-transparent lg:py-0">
      <p className="hidden text-small font-semibold uppercase tracking-widest text-ink lg:mb-2 lg:block">On this page</p>
      <ul ref={list} className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
        {sections.map(({ id, label }) => (
          <li key={id} className="shrink-0">
            <a href={`#${id}`} aria-current={active === id ? 'location' : undefined}
              className="flex min-h-11 items-center whitespace-nowrap px-2.5 text-small text-ink-muted hover:text-ink lg:block lg:min-h-0 lg:border-l-2 lg:border-hairline lg:py-1.5 lg:pl-3 aria-[current=location]:font-semibold aria-[current=location]:text-accent lg:aria-[current=location]:border-accent">
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
