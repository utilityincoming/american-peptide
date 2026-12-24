'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, ChevronsUpDown } from 'lucide-react'

export interface ComboboxOption {
  id: string
  label: string
  hint?: string
}

export default function Combobox({
  label,
  value,
  options,
  placeholder,
  onChange,
}: {
  label: string
  value: string
  options: ComboboxOption[]
  placeholder: string
  onChange: (id: string) => void
}) {
  const id = useId()
  const listId = `${id}-list`
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const selected = options.find((o) => o.id === value)
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((o) => `${o.label} ${o.hint ?? ''} ${o.id}`.toLowerCase().includes(q))
  }, [options, query])

  useEffect(() => {
    function onDoc(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  function choose(idValue: string) {
    onChange(idValue)
    setQuery('')
    setOpen(false)
  }

  return (
    <div ref={rootRef} className="relative min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && filtered[active] ? `${listId}-${filtered[active].id}` : undefined}
          value={open ? query : (selected?.label ?? '')}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => {
            setOpen(true)
            setQuery('')
            setActive(0)
          }}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
            setActive(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setOpen(true)
              setActive((i) => Math.min(i + 1, Math.max(filtered.length - 1, 0)))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((i) => Math.max(i - 1, 0))
            } else if (e.key === 'Enter' && open && filtered[active]) {
              e.preventDefault()
              choose(filtered[active].id)
            } else if (e.key === 'Escape') {
              setOpen(false)
              setQuery('')
            }
          }}
          className="min-h-12 w-full rounded-lg border border-slate-300 bg-white px-3 pr-10 text-sm text-slate-900 shadow-sm placeholder:text-slate-500"
        />
        <ChevronsUpDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
      </div>
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-slate-300 bg-white py-1 shadow-lg"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-sm text-slate-600">No matches</li>
          ) : (
            filtered.map((option, index) => (
              <li key={option.id} role="presentation">
                <button
                  type="button"
                  id={`${listId}-${option.id}`}
                  role="option"
                  aria-selected={option.id === value}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(option.id)}
                  className={`flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left text-sm ${
                    index === active ? 'bg-slate-100' : 'bg-white'
                  }`}
                >
                  <span>
                    <span className="block font-medium text-slate-900">{option.label}</span>
                    {option.hint && <span className="block text-xs text-slate-600">{option.hint}</span>}
                  </span>
                  {option.id === value && <Check className="h-4 w-4 text-slate-700" />}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
