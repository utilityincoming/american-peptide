'use client'

import { useState, useRef, useEffect, useCallback, useReducer } from 'react'
import { Send, SquarePen } from 'lucide-react'
import { PeptideAgentIcon } from '@/components/ResearchToolIcons'
import Save from '../research-atlas/workspace/Save'
import { finding } from '../research-atlas/workspace/collection'
import Link from 'next/link'
import Markdown, { preloadMarkdown } from '@/components/markdown/Markdown'
import { AnswerSources } from '@/components/markdown/AgentCitation'
import AnswerStructures from './AnswerStructures'
import SourcePassages from './SourcePassages'
import type { AgentSource } from '@/lib/agent-source-records'
import ProfilePanel from '@/components/ProfilePanel'
import {
  agentAccessReducer,
  canAsk,
  initialAgentAccess,
  parseChatReplyMeta,
} from '@/lib/pass-flow'
import { fetchAgentSummary } from '@/lib/pass-client'
import { turnstileToken } from '@/lib/turnstile-client'
import { ensureResearchAck } from '@/lib/research-ack'

type Role = 'user' | 'assistant'

interface Message {
  role: Role
  content: string
  sources?: AgentSource[]
}

function readSources(raw: unknown): AgentSource[] {
  if (!Array.isArray(raw)) return []
  return raw.slice(0, 8).filter(s => s && typeof s.title === 'string'
    && typeof s.label === 'string' && typeof s.url === 'string'
    && /^(?:\/[a-z]|https:\/\/(?:pubmed\.ncbi\.nlm\.nih\.gov|clinicaltrials\.gov|pubchem\.ncbi\.nlm\.nih\.gov|www\.uniprot\.org)\/)/.test(s.url)
    && (s.passage === null || typeof s.passage === 'string')
    && (s.note === undefined || typeof s.note === 'string')
    && Array.isArray(s.models) && s.models.every((m: unknown) => m === 'Human' || m === 'Animal' || m === 'In vitro'))
}

function freeSearchWord(n: number): string {
  return n === 1 ? 'search' : 'searches'
}

const LANDING_PROMPTS = [
  'What did the GHK-Cu skin study measure?',
  'Has BPC-157 been studied in humans?',
  'Which trials compared semaglutide and tirzepatide?',
  'Which receptor structures are available for retatrutide?',
  'What can a trial registration tell us?',
  'What can a purity test leave unanswered?',
]

const FOLLOW_UPS = [
  'Which findings come from studies in people?',
  'Do comparable studies disagree?',
  'What questions remain unanswered?',
]

const SOURCES = ['PubMed', 'PubChem', 'ClinicalTrials.gov', 'UniProt']

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 py-0.5">
      {[0, 140, 280].map((delay) => (
        <div
          key={delay}
          className="h-2 w-2 animate-bounce rounded-full bg-accent/50"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  )
}

function AgentAvatar() {
  return (
    <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-accent/15">
      <PeptideAgentIcon className="h-4 w-4 text-accent" />
    </div>
  )
}

export default function ResearchPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [profileSlug, setProfileSlug] = useState('')
  const [loading, setLoading] = useState(false)
  // Live grounding-progress label while the agent works (e.g. "Searching
  // PubMed…"), streamed from the server before the answer begins.
  const [toolStatus, setToolStatus] = useState<string | null>(null)
  // Daily allowance as one explicit state machine (src/lib/pass-flow.ts).
  // The server is the authority; this mirrors its reports.
  const [agent, dispatch] = useReducer(agentAccessReducer, initialAgentAccess)
  const { access, notice } = agent
  const limitReached = !canAsk(agent)
  const questionRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  // Session page context, set once from the ?ctx=kind:slug deep-link param
  // (e.g. a compound page hands off "compound:semaglutide"). Sent with every
  // request so bare follow-ups resolve to the compound the user came from.
  const pageCtx = useRef<{ kind: string; slug: string } | null>(null)

  useEffect(() => {
    // Keep the start of this answer in view as passages arrive. Scrolling
    // to the end of the source panel would skip the answer on mobile.
    questionRef.current?.scrollIntoView({ block: 'start' })
  }, [messages.length, loading])

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || loading || limitReached) return

      // Research-use acknowledgment, raised lazily at the first AI action for
      // viewers who haven't acknowledged yet. Returning/acked users pass through.
      if (!(await ensureResearchAck())) return

      const userMsg: Message = { role: 'user', content: trimmed }
      const next = [...messages, userMsg]

      setMessages(next)
      setInput('')
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto'
      }
      setLoading(true)
      preloadMarkdown()

      // Source cards belong to a single response, outside the conversation
      // sent to the model and the strict API message schema.
      const apiMessages = next.map(({ role, content }) => ({ role, content }))

      // Assemble per-request context: page (from the deep-link param) + an
      // optional reader profile from localStorage (forward-compatible with a
      // future settings UI). The server re-validates every field.
      const context: { page?: { kind: string; slug: string }; profile?: Record<string, unknown> } = {}
      if (pageCtx.current) context.page = pageCtx.current
      try {
        const profile: Record<string, unknown> = {}
        const raw = localStorage.getItem('ap_profile')
        if (raw) {
          const parsed = JSON.parse(raw)
          if (parsed && typeof parsed === 'object') Object.assign(profile, parsed)
        }
        if (Object.keys(profile).length) context.profile = profile
      } catch {
        // malformed/absent profile — send without it
      }
      const hasContext = Object.keys(context).length > 0

      try {
        const verification = messages.length > 0 ? await turnstileToken() : null
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ messages: apiMessages, stream: true, ...(hasContext ? { context } : {}), ...(verification ? { turnstileToken: verification } : {}) }),
        })

        const contentType = res.headers.get('content-type') ?? ''

        // Non-streaming reply: a legacy allowance response or a pre-flight
        // error (403/429/400/413/500). Handled exactly as before.
        if (!contentType.includes('text/event-stream')) {
          const data = await res.json().catch(() => ({}) as Record<string, unknown>)
          dispatch({ type: 'reply_received', reply: parseChatReplyMeta(res.status, data) })
          if (res.status === 402) {
            setMessages(messages)
            setInput(trimmed)
            return
          }
          if (!res.ok || typeof data.content !== 'string') {
            throw new Error(typeof data.error === 'string' ? data.error : 'Request failed')
          }
          setMessages((prev) => [...prev, { role: 'assistant', content: data.content as string, sources: readSources(data.sources) }])
          return
        }

        // Streaming reply (SSE). `tool` events drive the live progress label,
        // `delta` events carry the already-sanitized answer in render-safe
        // blocks, and the final `done` event carries the access metadata (or a
        // terminal error in place of an answer).
        if (!res.body) throw new Error('Request failed')

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        let assistantText = ''
        let started = false
        let streamError: string | null = null

        const appendBlock = (text: string) => {
          assistantText = assistantText ? `${assistantText}\n\n${text}` : text
          if (!started) {
            started = true
            setToolStatus(null)
            setMessages((prev) => [...prev, { role: 'assistant', content: assistantText }])
          } else {
            setMessages((prev) => {
              const copy = prev.slice()
              copy[copy.length - 1] = { role: 'assistant', content: assistantText }
              return copy
            })
          }
        }

        const handleEvent = (raw: unknown) => {
          if (!raw || typeof raw !== 'object') return
          const e = raw as { t?: string; label?: unknown; text?: unknown; content?: unknown; error?: unknown; sources?: unknown }
          if (e.t === 'tool' && typeof e.label === 'string') {
            if (!started) setToolStatus(e.label)
          } else if (e.t === 'delta' && typeof e.text === 'string') {
            appendBlock(e.text)
          } else if (e.t === 'done') {
            dispatch({ type: 'reply_received', reply: parseChatReplyMeta(200, e) })
            if (!started && typeof e.error === 'string') {
              streamError = e.error
            } else if (!started && typeof e.content === 'string' && e.content) {
              // No deltas arrived but the server composed content — render it.
              appendBlock(e.content)
            }
            if (started) {
              const sources = readSources(e.sources)
              setMessages(prev => prev.map((message, index) =>
                index === next.length && message.role === 'assistant' ? { ...message, sources } : message,
              ))
            }
          }
        }

        // SSE frames are blank-line separated; each `data:` line is one JSON event.
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          let sep: number
          while ((sep = buffer.indexOf('\n\n')) !== -1) {
            const frame = buffer.slice(0, sep)
            buffer = buffer.slice(sep + 2)
            for (const line of frame.split('\n')) {
              const m = /^data:\s?(.*)$/.exec(line)
              if (!m) continue
              try {
                handleEvent(JSON.parse(m[1]))
              } catch {
                // ignore a malformed frame
              }
            }
          }
        }

        if (!started) {
          throw new Error(streamError ?? 'Something went wrong. Please try again.')
        }
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: `**Error:** ${err instanceof Error ? err.message : 'Something went wrong. Please try again.'}`,
          },
        ])
      } finally {
        setToolStatus(null)
        setLoading(false)
      }
    },
    [messages, loading, limitReached],
  )

  // Deep link: /research?q=... auto-asks the question once on load, so prompt
  // hand-offs (e.g. the research-areas Agent box) land mid-conversation.
  const initialized = useRef(false)
  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    const params = new URLSearchParams(window.location.search)

    // ?ctx=kind:slug — capture page context before the first question fires.
    const KINDS = ['compound', 'research-area', 'comparison']
    const ctxParam = params.get('ctx')
    if (ctxParam) {
      const i = ctxParam.indexOf(':')
      if (i > 0) {
        const kind = ctxParam.slice(0, i)
        const slug = ctxParam.slice(i + 1)
        if (KINDS.includes(kind) && slug) {
          pageCtx.current = { kind, slug }
          if (kind === 'compound' && /^[a-z0-9-]{1,80}$/.test(slug)) setProfileSlug(slug)
        }
      }
    }

    const q = params.get('q')
    if (q && q.trim()) {
      // Each ask is a metered model run, so only a real visitor's browser auto-asks.
      // An automated/headless client that renders this page gets the question
      // prefilled instead (the server refuses crawlers as well).
      const automated =
        navigator.webdriver || /bot|crawl|spider|headless|lighthouse|preview/i.test(navigator.userAgent)
      if (automated) setInput(q)
      else sendMessage(q)
    }
  }, [sendMessage])

  // Load the remaining daily searches for the counter.
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      // The counter is informational — the server enforces the limit regardless.
      const summary = await fetchAgentSummary()
      if (summary && !cancelled) dispatch({ type: 'summary_loaded', summary })
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])


  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
    const el = e.target
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }

  // Landing state: nothing asked yet. Show a conversion-focused hero (value
  // prop + trust signals + guided prompts) instead of a bare chat bubble.
  const isLanding = messages.length === 0 && !loading

  const freeHint =
    access.status === 'free'
      ? `${access.remaining} of ${access.limit} left today · no account`
      : access.status === 'exhausted'
        ? `0 of ${access.limit} left today · resets midnight UTC`
        : 'No account needed'

  // The exhausted-allowance notice. Reused by whichever composer is mounted
  // (only one is at a time), so the same element reference is safe.
  const accessOffer =
    access.status === 'exhausted' ? (
      <div
        role="status"
        className="mb-3 rounded-2xl border border-accent/25 bg-accent/[0.07] px-4 py-4 text-sm text-ink/75"
      >
        <p className="font-medium text-ink/95">
          You&rsquo;ve used today&rsquo;s {access.limit} {freeSearchWord(access.limit)}.
        </p>
        <p className="mt-1 text-xs leading-relaxed text-ink-subtle">
          Your allowance resets at 00:00 UTC. The{' '}
          <Link href="/catalog" className="underline-offset-2 hover:underline">catalog</Link>
          {' '}and{' '}
          <Link href="/trials" className="underline-offset-2 hover:underline">trials</Link>
          {' '}stay open.
        </p>
      </div>
    ) : null

  // One composer, two placements: a prominent `hero` variant that anchors the
  // empty landing as its primary CTA, and the `docked` bar once a conversation
  // is underway. Only one is mounted at a time, so the shared textareaRef is
  // unambiguous.
  const renderComposer = (variant: 'hero' | 'docked') => {
    const hero = variant === 'hero'
    return (
      <>
        {accessOffer}
        <div
          className={`flex items-end gap-3 rounded-2xl border border-hairline bg-fill px-4 transition-colors focus-within:border-accent/25 ${
            hero ? 'py-3 shadow-[0_8px_30px_rgba(0,0,0,0.12)]' : 'py-3'
          }`}
        >
          <textarea
            aria-label={hero ? 'Peptide research question' : 'Follow-up question'}
            ref={textareaRef}
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            onFocus={preloadMarkdown}
            placeholder={
              hero
                ? 'Ask about a peptide, a mechanism, or a clinical trial…'
                : 'Ask about peptide sequences, clinical trials, or literature…'
            }
            rows={hero ? 2 : 1}
            disabled={loading || limitReached}
            className={`flex-1 resize-none bg-transparent text-ink placeholder:text-ink-subtle outline-none disabled:opacity-50 ${
              hero ? 'text-base' : 'text-sm'
            }`}
            style={{ maxHeight: '160px' }}
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading || limitReached}
            aria-label="Send message"
            className={`flex flex-shrink-0 items-center justify-center rounded-xl bg-[#7EE0B5] text-[#0E1512] transition-all hover:bg-[#A6F0CC] hover:shadow-[0_0_20px_rgba(126,224,181,0.3)] disabled:cursor-not-allowed disabled:opacity-25 ${
              hero ? 'h-9 w-9' : 'h-8 w-8'
            }`}
          >
            <Send className={hero ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
          </button>
        </div>
        <p className={`relative mt-2 text-center text-[10px] text-ink-subtle ${!hero && notice ? 'truncate' : ''}`}>
          {!hero && access.status === 'free' && (
            <span className="text-ink-subtle">
              {access.remaining} of {access.limit} left today · no account ·{' '}
            </span>
          )}
          {!hero && access.status === 'exhausted' && (
            <span className="text-ink-subtle">0 of {access.limit} left today · resets midnight UTC ·{' '}</span>
          )}
          {!hero && notice ? <span className="text-ink-subtle">{notice} ·{' '}</span> : 'Shift + Enter for new line · '}
          AI outputs are computational hypotheses requiring experimental validation
          {hero && (
            <span className="absolute inset-x-0 top-full mt-1 text-center text-[10px] text-ink-subtle">
              No account, no card. The cap is a running-cost cap.
            </span>
          )}
        </p>
      </>
    )
  }

  return (
    <div className="flex h-[calc(100svh-var(--app-header-h,3.8125rem))] flex-col bg-surface text-ink">

      {/* ── Page identity ── On the landing the hero and the site nav already
          identify the agent, so the in-app bar is suppressed to avoid a third
          redundant "Peptide Agent" and to give the hero the full viewport. */}
      {!isLanding && (
        <header className="flex flex-shrink-0 items-center justify-between border-b border-hairline px-4 py-3 md:px-6">
          <div className="flex items-center gap-2">
            <AgentAvatar />
            <h1 className="text-sm font-medium">Peptide Agent</h1>
          </div>

          <div className="flex items-center gap-1">
            <ProfilePanel />
            <button
              aria-label="New chat"
              disabled={loading}
              onClick={() => {
                pageCtx.current = null
                setProfileSlug('')
                window.history.replaceState(null, '', '/research')
                setMessages([])
                setInput('')
              }}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-ink-subtle transition-colors hover:bg-fill-strong hover:text-ink"
            >
              <SquarePen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New chat</span>
            </button>
          </div>
        </header>
      )}

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto">
        {isLanding ? (
          <div className="mx-auto flex min-h-full max-w-2xl flex-col justify-center px-4 py-6 md:px-6">
            {/* Hero — value proposition */}
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15">
                <PeptideAgentIcon className="h-6 w-6 text-accent" />
              </div>
              <p className="mb-1.5 text-xs font-medium uppercase tracking-[0.18em] text-accent">
                Peptide Agent
              </p>
              <h1 className="text-balance text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                What does the evidence show?
              </h1>
              <p className="mx-auto mt-2.5 max-w-xl text-pretty text-sm leading-relaxed text-ink-subtle">
                Explore peptide research in cells, animals and people. Expand a cited passage to check what the study measured.
              </p>

              {/* Trust row — the primary sources behind every answer */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-[11px] text-ink-subtle">
                <span className="text-ink-subtle">Searches</span>
                {SOURCES.map((src) => (
                  <span
                    key={src}
                    className="rounded-full border border-hairline bg-fill px-2.5 py-1 font-medium text-ink/60"
                  >
                    {src}
                  </span>
                ))}
              </div>

              <p className="mt-3 text-xs text-ink-subtle">{freeHint}</p>
              <Link href="/research-atlas/workspace" prefetch={false} className="inline-flex min-h-11 items-center text-sm text-accent hover:underline">Research workspace →</Link>
            </div>

            {/* Primary CTA — the input leads on the landing. */}
            <div className="mb-5">{renderComposer('hero')}</div>

            {/* Guided prompts — one compact grid so hero + input + prompts
                stay above the fold without scrolling. */}
            <div>
              <p className="mb-2 px-1 text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                Try asking
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {LANDING_PROMPTS.map((s) => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-hairline bg-fill px-3.5 py-2.5 text-left text-sm text-ink/70 sm:min-h-16 transition-colors hover:border-accent/25 hover:bg-fill-strong hover:text-ink"
                  >
                    <span>{s}</span>
                    <Send className="h-3 w-3 flex-shrink-0 text-ink-subtle transition-colors group-hover:text-accent" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
        <div className="mx-auto max-w-6xl px-4 py-6 md:px-6">
          {messages.map((msg, idx) => msg.role === 'user' ? (
            <div key={idx} ref={idx >= messages.length - 2 ? questionRef : undefined} className="mb-4 flex scroll-mt-4 justify-end">
              <p className="max-w-[88%] rounded-2xl rounded-tr-sm bg-accent/[0.12] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-ink wrap-anywhere md:max-w-2xl">
                {msg.content}
              </p>
            </div>
          ) : (
            <div key={idx} className="mb-8 grid items-start gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(20rem,1fr)] lg:gap-6">
              <div className="min-w-0 rounded-2xl rounded-tl-sm border border-hairline bg-fill p-4 text-sm text-ink wrap-anywhere sm:p-5">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-ink-muted">
                  <AgentAvatar /> Answer
                  {!!msg.sources?.length && (
                    <a className="ml-auto inline-flex min-h-10 items-center text-accent underline underline-offset-2 lg:hidden" href={'#answer-sources-' + (idx + 1) / 2}>
                      {msg.sources.length === 1 ? 'View source' : 'View ' + msg.sources.length + ' sources'} ↓
                    </a>
                  )}
                </div>
                <AnswerSources.Provider value={msg.sources}>
                  <Markdown text={msg.content} variant="agent" />
                </AnswerSources.Provider>
                {!!msg.sources?.length && (
                  <>
                    <AnswerStructures sources={msg.sources} />
                    <Save item={finding(msg.content, msg.sources)} label="Save answer on this device" />
                  </>
                )}
                {idx === messages.length - 1 && !!msg.sources?.length && !loading && !limitReached && !input && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-hairline pt-3">
                    <p className="w-full text-xs font-medium text-ink-muted">Explore the evidence</p>
                    {FOLLOW_UPS.map(prompt => (
                      <button key={prompt} type="button"
                        className="rounded-lg border border-hairline bg-surface px-3 py-2 text-left text-xs text-ink-subtle hover:border-accent hover:text-ink"
                        onClick={() => {
                          setInput(prompt)
                          textareaRef.current?.focus()
                        }}
                      >{prompt}</button>
                    ))}
                  </div>
                )}
                {msg.sources?.length === 0 && (
                  <p className="mt-3 border-t border-hairline pt-3 text-xs text-ink-muted">No matching source passage was available for this answer.</p>
                )}
              </div>
              {!!msg.sources?.length && <SourcePassages sources={msg.sources} turn={(idx + 1) / 2} />}
            </div>
          ))}

          {/* Typing indicator — shown until the answer starts streaming in. While
              the agent grounds the answer, it names the source being queried. */}
          {loading && messages[messages.length - 1]?.role !== 'assistant' && (
            <div className="mb-5 flex gap-3">
              <div className="mt-0.5">
                <AgentAvatar />
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl rounded-tl-sm border border-hairline bg-fill px-4 py-3">
                <TypingIndicator />
                {toolStatus && (
                  <span className="text-xs text-ink-subtle" aria-live="polite">
                    {toolStatus}
                  </span>
                )}
              </div>
            </div>
          )}


        </div>
        )}
      </div>

      {/* ── Input bar ── docked once a conversation is underway; on the empty
          landing the composer leads inside the hero instead. */}
      {!isLanding && (
        <div className="flex-shrink-0 border-t border-hairline px-4 py-4 md:px-6">
          <div className="mx-auto max-w-3xl">
            {profileSlug && (
              <Link href={'/catalog/' + profileSlug} className="mb-2 block truncate text-xs text-accent hover:underline">
                ← Back to {profileSlug} profile
              </Link>
            )}
            {renderComposer('docked')}
          </div>
        </div>
      )}
    </div>
  )
}
