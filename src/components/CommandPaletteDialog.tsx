'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  FlaskConical,
  Layers,
  Compass,
  CornerDownLeft,
  ArrowDown,
  ArrowUp,
  X,
} from 'lucide-react'
import { loadSearchIndex } from '@/lib/search-index-client'
import { buildGroups, peptideSearch, type CommandItem, type PeptideSearch } from '@/lib/library-search'
import MotifSnippet, { describeMotif } from './MotifSnippet'

const icons = { peptide: FlaskConical, category: Layers, page: Compass }

/**
 * The search dialog itself: catalog index, motif search and results. Loaded on
 * demand by the header's CommandPalette shell (see CommandPalette.tsx) so the
 * peptide catalog isn't in every page's initial JavaScript. It is mounted only
 * while open, so closing discards the query and selection.
 */
export default function CommandPaletteDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)

  // undefined while loading, null if the index could not be fetched.
  const [search, setSearch] = useState<PeptideSearch | null | undefined>(undefined)
  useEffect(() => {
    let live = true
    void loadSearchIndex().then((cards) => {
      if (live) setSearch(cards ? peptideSearch(cards) : null)
    })
    return () => {
      live = false
    }
  }, [])
  const groups = useMemo(() => buildGroups(query, search ?? null), [query, search])
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups])

  // A new query restarts the selection at the top (adjusted during render).
  const [selectedFor, setSelectedFor] = useState(query)
  if (selectedFor !== query) {
    setSelectedFor(query)
    setSelected(0)
  }

  useEffect(() => {
    const previousFocus = document.activeElement
    const t = window.setTimeout(() => inputRef.current?.focus(), 10)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.clearTimeout(t)
      document.body.style.overflow = prevOverflow
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true })
      }
    }
  }, [])

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-cmd-index="${selected}"]`,
    )
    el?.scrollIntoView({ block: 'nearest' })
  }, [selected])

  const choose = useCallback(
    (item: CommandItem) => {
      onClose()
      router.push(item.href)
    },
    [onClose, router],
  )

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelected((s) => (flat.length ? (s + 1) % flat.length : 0))
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelected((s) =>
        flat.length ? (s - 1 + flat.length) % flat.length : 0,
      )
      return
    }
    if (e.key === 'Enter') {
      const item = flat[selected]
      if (item) {
        e.preventDefault()
        choose(item)
      }
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Site search"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          onClose()
        }
        if (event.key === 'Tab') {
          const controls = event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not([tabindex="-1"]), input',
          )
          const first = controls[0]
          const last = controls[controls.length - 1]
          const from = event.shiftKey ? first : last
          const to = event.shiftKey ? last : first
          if (event.target === from) {
            event.preventDefault()
            to?.focus()
          }
        }
      }}
      className="fixed inset-0 z-[60] flex items-start justify-center px-2 pt-3 pb-4 sm:px-4 sm:pt-[8vh]"
    >
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        onClick={() => onClose()}
        className="absolute inset-0 bg-surface-deep/75 backdrop-blur-sm"
      />

      <div className="relative flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-hairline bg-surface sm:max-h-[84dvh] shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
        <div className="directory-label search-heading">Search the library</div>
        <div className="flex items-center gap-3 border-b-2 border-hairline bg-wash px-4 pb-3 focus-within:border-[var(--crest-wave)]">
          <Search className="h-4 w-4 shrink-0 text-ink-subtle" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKey}
            placeholder="Search names, mechanisms, questions or motifs…"
            className="min-w-0 flex-1 bg-transparent font-serif text-2xl text-ink placeholder:text-ink-subtle focus:outline-none sm:text-3xl"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-label="Search query"
            aria-controls="cmd-results"
            aria-activedescendant={
              flat[selected] ? `cmd-${flat[selected].id}` : undefined
            }
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(''); inputRef.current?.focus() }}
              aria-label="Clear search"
              className="min-h-11 text-sm text-[var(--crest-wave)] hover:underline"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => onClose()}
            aria-label="Close search"
            className="absolute top-1 right-3 grid size-11 place-items-center rounded-md text-ink hover:bg-fill-strong"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {search === undefined && (
          <p role="status" className="px-3 py-2 text-xs text-ink-subtle">
            Loading peptides…
          </p>
        )}
        {search === null && (
          <p role="status" className="px-3 py-2 text-xs text-ink-subtle">
            Peptide search is unavailable right now. Pages and categories still work.
          </p>
        )}
        <div
          ref={listRef}
          id="cmd-results"
          role="listbox"
          aria-label="Search results"
          className="max-h-[73dvh] overflow-y-auto overscroll-contain px-2 sm:max-h-[60dvh] sm:px-4"
        >
          {flat.length === 0 && search === undefined ? null : flat.length === 0 ? (
            <div className="px-3 py-10 text-center text-sm text-ink-subtle">
              No results for{' '}
              <span className="text-ink/70">&ldquo;{query}&rdquo;</span>.
              Try a peptide name, alias, or category.
            </div>
          ) : (
            groups.map((g) => {
              const startIndex = flat.indexOf(g.items[0])
              const Icon = icons[g.items[0].kind]
              return (
                <div key={g.title} className="mb-1">
                  <div className="flex items-center gap-2 px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-widest text-[var(--crest-wave)]">
                    <Icon className="h-3 w-3 text-accent" />
                    {g.title}
                  </div>
                  {g.items.map((item, i) => {
                    const idx = startIndex + i
                    const active = idx === selected
                    return (
                      <button
                        type="button"
                        key={item.id}
                        id={`cmd-${item.id}`}
                        role="option"
                        aria-label={item.hit ? item.label + '. ' + describeMotif(item.hit) : undefined}
                        aria-selected={active}
                        data-cmd-index={idx}
                        onMouseEnter={() => setSelected(idx)}
                        onClick={() => choose(item)}
                        className={
                          'flex w-full items-center gap-3 border-t border-hairline px-3 py-3 text-left transition-colors ' +
                          (active
                            ? 'bg-panel text-ink shadow-[inset_3px_0_var(--crest-coral)]'
                            : 'text-ink/80 hover:bg-fill-strong')
                        }
                      >
                        <div className="min-w-0 flex-1">
                          <div className="items-baseline gap-2 sm:flex">
                            <span className="block max-w-full shrink-0 truncate font-serif text-xl text-ink">
                              {item.label}
                            </span>
                            {item.hint && (
                              <span className="block truncate text-[11px] text-ink-subtle">
                                {item.hint}
                              </span>
                            )}
                          </div>
                          <MotifSnippet hit={item.hit} />
                          {item.subtitle && (
                            <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-ink-muted">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                        <CornerDownLeft
                          className={
                            'h-3.5 w-3.5 shrink-0 transition-opacity ' +
                            (active
                              ? 'text-accent opacity-100'
                              : 'opacity-0')
                          }
                        />
                      </button>
                    )
                  })}
                </div>
              )
            })
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-hairline bg-fill px-4 py-2 text-[11px] text-ink-subtle">
          <div className="flex items-center gap-3">
            <Hint icon={<ArrowDown className="h-3 w-3" />}>
              <Hint icon={<ArrowUp className="h-3 w-3" />}>navigate</Hint>
            </Hint>
            <Hint icon={<CornerDownLeft className="h-3 w-3" />}>open</Hint>
          </div>
          <span>
            {flat.length} result{flat.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>
    </div>
  )
}

function Hint({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-hairline-strong bg-fill text-ink-subtle">
        {icon}
      </span>
      <span>{children}</span>
    </span>
  )
}
