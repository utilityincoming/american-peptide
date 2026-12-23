'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import { Search, ArrowRight } from 'lucide-react'
import { discoveryEvent } from '@/lib/discovery-events'
import { loadSearchIndex } from '@/lib/search-index-client'
import type { CommandItem } from '@/lib/library-search'
import type { DiscoveryFields } from '@/lib/catalog-discovery'
import CatalogFloor from './CatalogFloor'
import Link from './HoverPrefetchLink'

const subscribe = () => () => {}
const shortcut = () => /Mac|iPhone|iPad|iPod/i.test(navigator.userAgent) ? '⌘ K' : 'Ctrl K'

async function loadLibrary() {
  const [library, cards] = await Promise.all([import('@/lib/library-search'), loadSearchIndex()])
  const index = cards ? library.peptideSearch(cards) : null
  return { find: (query: string) => library.homeResults(query, index), complete: !!cards }
}

type Library = Awaited<ReturnType<typeof loadLibrary>>

type SearchProps = {
  children?: React.ReactNode
  floors?: Record<string, DiscoveryFields['floor']>
  lookup?: {
    name: string
    external: boolean
    change: (name: string) => void
    submit: () => void
  }
}

export default function HomeSearch({ floors, lookup, children }: SearchProps) {
  const input = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const keys = useSyncExternalStore(subscribe, shortcut, () => 'Ctrl K')
  const pending = useRef<Promise<Library | null> | null>(null)
  const [library, setLibrary] = useState<Library | null>(null)
  const [localQuery, setLocalQuery] = useState('')
  const query = lookup?.name ?? localQuery
  const setQuery = lookup?.change ?? setLocalQuery
  const external = lookup?.external
  const fieldId = lookup ? 'compound-search' : 'home-search'
  const [open, setOpen] = useState(false)
  const term = query.trim()
  const items = open && !external && term ? library?.find(term).items ?? [] : []
  const catalog = '/catalog?q=' + encodeURIComponent(term)

  // Observe the field itself, including the space covered by the sticky header.
  useEffect(() => {
    if (fieldId !== 'home-search') return
    const field = input.current!
    const header = document.querySelector('header.site-shell')
    if (!header || !('IntersectionObserver' in window)) return
    let observer: IntersectionObserver
    const resize = new ResizeObserver(() => {
      observer?.disconnect()
      observer = new IntersectionObserver(([entry]) => {
        field.toggleAttribute('data-away', !entry.isIntersecting)
      }, { rootMargin: '-' + header.clientHeight + 'px 0px 0px' })
      observer.observe(field)
    })
    resize.observe(header)
    return () => { resize.disconnect(); observer?.disconnect() }
  }, [fieldId])

  function prepare() {
    pending.current ??= loadLibrary().then(result => {
      setLibrary(result)
      if (!result.complete) pending.current = null
      return result
    }).catch(() => {
      pending.current = null
      return null
    })
    return pending.current
  }

  function focusSearch() {
    if (external) return
    void prepare()
    setOpen(true)
  }

  function badge(item: CommandItem) {
    const floor = item.kind === 'peptide' && floors?.[item.id.slice('peptide-'.length)]
    if (floor) return <CatalogFloor floor={floor} />
    return <span className="text-xs text-ink-muted">{item.kind === 'page' ? 'Page' : item.kind === 'category' ? 'Category' : 'Profile'}</span>
  }

  return (
    <div className="relative mt-6" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }} onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        event.preventDefault()
        input.current?.focus()
        setOpen(false)
      }
      if (external || !open || !term || !['ArrowDown', 'ArrowUp'].includes(event.key)) return
      const form = (event.target as HTMLElement).closest('form')
      if (!form) return
      const links = Array.from(form.querySelectorAll('a'))
      const index = links.indexOf(event.target as HTMLAnchorElement)
      event.preventDefault()
      const next = event.key === 'ArrowDown' ? links[index + 1] : links[index === -1 ? links.length - 1 : index - 1]
      ;(next ?? input.current)?.focus()
    }}>
      <form action="/catalog" method="get" role="search" aria-label={lookup ? 'Compound lookup' : 'Search American Peptide'}
        onSubmit={async event => {
          event.preventDefault()
          if (!term) return
          if (lookup?.external) {
            lookup.submit()
            return
          }
          const results = library ?? await prepare()
          if (input.current?.value.trim() !== term || input.current.name !== 'q') return
          setOpen(false)
          if (!lookup) discoveryEvent('home_search')
          router.push(results?.find(term).destination ?? catalog)
        }}>
        <div className="search-field relative flex items-center gap-1 rounded-xl border bg-white p-1.5 text-[#102c43] focus-within:ring-2 focus-within:ring-accent">
          <Search className="ml-2 hidden size-5 shrink-0 text-[#526c77] sm:block" aria-hidden />
          <label htmlFor={fieldId} className="sr-only">{external ? 'Compound name for PubChem' : lookup ? 'Search the catalog' : 'Peptide name, alias, sequence, tool or topic'}</label>
          <input id={fieldId} ref={input} name={external ? undefined : 'q'} type="search" required
            maxLength={external ? 200 : undefined} placeholder={external ? 'Compound name' : 'Name, sequence or tool'}
            className="min-h-12 min-w-0 flex-1 px-1 text-base placeholder:text-[#526c77] sm:px-2"
            autoComplete="off" aria-keyshortcuts={lookup ? undefined : 'Control+K Meta+K'}
            value={query} onFocus={focusSearch} onChange={event => {
              setQuery(event.target.value)
              setOpen(!external)
            }} />
          {!lookup && !query && <kbd className="mr-2 hidden rounded border border-[#ccd9de] bg-[#f3f7f7] px-1.5 py-1 text-xs text-[#50677a] lg:block">{keys}</kbd>}
          <button className="flex min-h-12 items-center gap-2 rounded-lg bg-[#10545a] px-3 text-sm font-semibold text-white hover:underline sm:px-5">{external ? 'Look up' : 'Search'} <ArrowRight aria-hidden className="hidden size-4 lg:block" /></button>
        </div>
        <span className="sr-only" role="status">{open && !external && term && `${items.length} suggestions. Use the arrow keys to select a result.`}</span>
        {open && !external && term && (
          <div className="mt-2 max-h-[48dvh] divide-y divide-hairline overflow-auto rounded-lg border border-hairline bg-panel text-sm text-ink shadow-lg">
            {items.map(item => (
              <Link key={item.id} href={item.href} onClick={() => { if (!lookup) discoveryEvent('home_suggestion') }}
                className="flex min-h-12 flex-wrap items-center justify-between gap-1 px-3 py-2 font-medium wrap-anywhere hover:bg-fill focus:bg-fill">
                {item.label}{badge(item)}
              </Link>
            ))}
            <Link href={catalog} className="block min-h-11 px-3 py-3 font-semibold text-accent hover:underline">Search the full catalog →</Link>
          </div>
        )}
      </form>
      {!lookup && <div className="home-examples mt-2 flex flex-wrap items-center gap-x-3 text-sm text-ink-muted sm:gap-x-4">
        Try
        {['Semaglutide', 'Clinical Trials', 'COA Decoder'].map(name => (
          <button key={name} className="min-h-11 font-semibold text-accent underline underline-offset-4" onClick={() => {
            setQuery(name)
            input.current?.focus()
            focusSearch()
          }}>{name}</button>
        ))}
      </div>}
      {children}
    </div>
  )
}
