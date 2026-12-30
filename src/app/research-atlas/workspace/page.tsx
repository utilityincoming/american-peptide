import Link from 'next/link'
import Collection from './Collection'
import { workspace } from './collection'

export const metadata = {
  title: 'Research workspace',
  alternates: { canonical: workspace },
  robots: { index: false, follow: true },
}

export default function Page() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-12">
      <Link className="reference-link" href="/research-atlas">← Research atlas</Link>
      <h1 className="mt-4 font-serif text-4xl tracking-tight sm:text-5xl">Research workspace</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-muted">
        Saved in this browser on this device. Anyone using this browser profile can see these records.
        Export a copy before clearing site data.
      </p>
      <nav aria-label="Find research" className="my-4 flex flex-wrap gap-x-5 text-sm font-medium text-accent">
        <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas/structures/browse" prefetch={false}>Browse structures →</Link>
        <Link className="inline-flex min-h-11 items-center hover:underline" href="/research-atlas/structures" prefetch={false}>Compare in 3D →</Link>
        <Link className="inline-flex min-h-11 items-center hover:underline" href="/research" prefetch={false}>Peptide Agent →</Link>
      </nav>
      <Collection />
    </div>
  )
}
