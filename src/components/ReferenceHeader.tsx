import type { ReactNode } from 'react'
import Link from 'next/link'

export function ToolHeader({ title, children, beta, actions }: {
  title: string
  children: ReactNode
  beta?: boolean
  actions?: ReactNode
}) {
  return (
    <ReferenceHeader
      label={<><Link href="/tools" className="hover:underline">Research tools</Link>{beta && ' / Beta'}</>}
      title={title}
      actions={actions}
      band
    >
      {children}
    </ReferenceHeader>
  )
}

export default function ReferenceHeader({ label, title, children, actions, band }: {
  band?: boolean
  label: ReactNode
  title: string
  children: ReactNode
  actions?: ReactNode
}) {
  return (
    <header className={`mb-6 flex flex-wrap items-end justify-between gap-5 ${band ? 'atlantic-band rounded-xl border border-hairline p-4 sm:p-7' : 'border-b border-hairline-strong pb-6'}`}>
      <div className="min-w-0 max-w-2xl">
        <p className="reference-label mb-2">{label}</p>
        <h1 className="reference-heading wrap-anywhere">{title}</h1>
        <div className="mt-2 text-base leading-relaxed text-ink-muted">{children}</div>
      </div>
      {actions}
    </header>
  )
}
