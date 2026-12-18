import type { ReactNode } from 'react'
import { AlertCircle } from 'lucide-react'
import {
  THEME_DISCLAIMER_BODY,
  THEME_DISCLAIMER_LEAD,
  themeByline,
  type ThemePage,
} from '@/lib/theme-editorial'

/** Reviewer byline, placed above a theme page's first section. */
export function ThemeByline({ page, className = 'mt-3' }: { page: ThemePage; className?: string }) {
  return <p className={`${className} text-xs text-ink-subtle`}>{themeByline(page)}</p>
}

/**
 * The single, bottom disclaimer on a theme page. `note` carries the page's own
 * regulatory or data-status facts, kept verbatim beneath the standard line.
 */
export function ThemeDisclaimer({ note, className = '' }: { note?: ReactNode; className?: string }) {
  return (
    <section
      data-theme-disclaimer
      className={`flex gap-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-5 ${className}`}
    >
      <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-400" />
      <div className="space-y-2 text-xs leading-relaxed text-ink-subtle">
        <p>
          <strong className="text-ink">{THEME_DISCLAIMER_LEAD}</strong> {THEME_DISCLAIMER_BODY}
        </p>
        {note ? <p>{note}</p> : null}
      </div>
    </section>
  )
}
