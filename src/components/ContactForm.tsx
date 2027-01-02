'use client'

import { useId, useMemo, useState } from 'react'
import { useLoadOnHydrate } from '@/lib/use-hydrated'
import { ArrowRight, Mail } from 'lucide-react'
import { CONTACT_EMAIL } from '@/lib/contact'

// Where messages land. Single inbox configured via src/lib/contact.ts
// (NEXT_PUBLIC_CONTACT_EMAIL, defaulting to contact@americanpeptide.com).
const INBOX = CONTACT_EMAIL

type Topic = 'agent' | 'correction' | 'data' | 'partnership' | 'general'

const TOPICS: { value: Topic; label: string }[] = [
  { value: 'agent', label: 'Peptide Agent feedback' },
  { value: 'correction', label: 'Catalog correction' },
  { value: 'data', label: 'Data / API' },
  { value: 'partnership', label: 'Partnership / supplier' },
  { value: 'general', label: 'General' },
]

export default function ContactForm() {
  const [topic, setTopic] = useState<Topic>('agent')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [prefilledRef, setPrefilledRef] = useState<{ compound: string; section: string } | null>(null)
  const nameId = useId()
  const emailId = useId()
  const msgId = useId()

  // Prefill from ?topic= and a ?compound=&section= correction link.
  useLoadOnHydrate(() => {
    const sp = new URLSearchParams(window.location.search)
    const t = sp.get('topic')
    if (
      t === 'agent' ||
      t === 'correction' ||
      t === 'data' ||
      t === 'partnership' ||
      t === 'general'
    ) {
      setTopic(t)
    }
    const compound = sp.get('compound')?.trim() ?? ''
    const section = sp.get('section')?.trim() ?? ''
    if (compound) {
      setTopic('correction')
      const cleanSection = section || 'Identity & citations'
      setPrefilledRef({ compound, section: cleanSection })
      setMessage(
        (prev) =>
          prev ||
          `Compound: ${compound}\nSection: ${cleanSection}\n\nCorrection or citation note:\n`,
      )
    }
  })

  const mailtoHref = useMemo(() => {
    const to = INBOX
    const label = TOPICS.find((t) => t.value === topic)?.label ?? 'Inquiry'
    const refTag = prefilledRef
      ? ` ${prefilledRef.compound} (${prefilledRef.section})`
      : ''
    const subject = `[${label}]${refTag} ${name ? `from ${name}` : 'AmericanPeptide.com'}`
    const body = `${message}\n\n— ${name || 'A researcher'}${
      email ? ` (${email})` : ''
    }`
    return `mailto:${to}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`
  }, [topic, name, email, message, prefilledRef])

  // Zero-PII support: email and name are optional for catalog corrections / citation flags;
  // clicking "Send message" opens the visitor's local mail client directly (nothing stored on server).
  const canSend =
    message.trim() !== '' && (topic === 'correction' || email.trim() !== '')

  return (
    <form
      className="rounded-2xl border border-hairline bg-fill p-6 md:p-8"
      onSubmit={(e) => {
        // Open the user's mail client with a prefilled message.
        if (!canSend) e.preventDefault()
      }}
      action={mailtoHref}
      method="get"
    >
      {/* Topic */}
      <fieldset className="mb-5">
        <legend className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
          What&apos;s this about?
        </legend>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((t) => (
            <label
              key={t.value}
              className={
                'inline-flex cursor-pointer items-center rounded-full border px-3 py-1 text-xs font-medium transition-colors ' +
                (topic === t.value
                  ? 'border-accent/40 bg-accent/15 text-accent'
                  : 'border-hairline bg-fill text-ink-subtle hover:border-hairline-strong hover:text-ink')
              }
            >
              <input
                type="radio"
                name="topic"
                value={t.value}
                checked={topic === t.value}
                onChange={() => setTopic(t.value)}
                className="sr-only"
              />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={nameId}
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle"
          >
            Name
          </label>
          <input
            id={nameId}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Dr. Ada Lovelace"
            className="w-full rounded-xl border border-hairline bg-fill px-3 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-accent/40 focus:outline-none focus:ring-1 focus:ring-accent/40"
          />
        </div>
        <div>
          <label
            htmlFor={emailId}
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle"
          >
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            <input
              id={emailId}
              type="email"
              inputMode="email"
              autoComplete="email"
              required={topic !== 'correction'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={topic === 'correction' ? 'Optional for corrections' : 'you@lab.org'}
              className="w-full rounded-xl border border-hairline bg-fill py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-accent/40 focus:outline-none focus:ring-1 focus:ring-accent/40"
            />
          </div>
        </div>
      </div>

      <div className="mt-4">
        <label
          htmlFor={msgId}
          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-subtle"
        >
          Message
        </label>
        <textarea
          id={msgId}
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us what the Agent got wrong, the peptide we're missing, or what you'd like to build with the data…"
          className="w-full resize-y rounded-xl border border-hairline bg-fill px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-subtle focus:border-accent/40 focus:outline-none focus:ring-1 focus:ring-accent/40"
        />
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] leading-relaxed text-ink-subtle">
          Opens in your mail app — nothing is stored on a server, and your note
          reaches the team directly.
        </p>
        <button
          type="submit"
          disabled={!canSend}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-action px-5 py-2.5 text-sm font-semibold text-surface transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Send message
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  )
}
