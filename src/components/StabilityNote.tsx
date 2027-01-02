// Renders what src/lib/peptide-stability.ts knows about one compound, and
// nothing at all for the majority that have no specific data. Safe in a client
// bundle: the stability table is a few KB and never imports the catalog.
import { BASIS_LABEL, fragileNote, labelWindows } from '@/lib/peptide-stability'

export default function StabilityNote({ slug, className = '' }: { slug?: string; className?: string }) {
  const fragile = slug ? fragileNote(slug) : undefined
  const labels = slug ? labelWindows(slug) : []
  if (!fragile && labels.length === 0) return null

  return (
    <div className={`space-y-4 ${className}`}>
      {fragile && (
        <section aria-label="Keeps badly in solution" className="rounded-xl border border-hairline-strong bg-fill p-4 text-sm leading-relaxed text-ink-muted">
          <p className="font-medium text-ink">This one keeps badly in solution</p>
          <p className="mt-1">{fragile.reason}</p>
          <p className="mt-2">{fragile.care}</p>
          <ul className="mt-2 space-y-1">
            {fragile.citations.map((citation) => (
              <li key={citation.url}>
                <span className="text-ink-subtle">{BASIS_LABEL[citation.basis]}: </span>
                <a className="text-accent underline underline-offset-4" href={citation.url}>{citation.title}</a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {labels.length > 0 && (
        <section aria-label="In-use windows on approved labels" className="rounded-xl border border-hairline p-4 text-sm leading-relaxed text-ink-muted">
          <p className="font-medium text-ink">What approved products say</p>
          <ul className="mt-1 space-y-1">
            {labels.map((label) => (
              <li key={label.url + label.product}>
                <a className="text-accent underline underline-offset-4" href={label.url}>{label.product}</a>
                {': '}{label.window}
              </li>
            ))}
          </ul>
          <p className="mt-2">
            These windows were established for one tested formulation. They do not carry over to research material, and
            products of the same peptide can differ.
          </p>
        </section>
      )}
    </div>
  )
}
