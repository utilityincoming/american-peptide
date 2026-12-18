import type { ReactNode } from 'react'
import Link from 'next/link'
import DirectoryArt from '@/components/DirectoryArt'

export default function SourcesHeader({ name, note, children }: {
  name?: string
  note: ReactNode
  children?: ReactNode
}) {
  return (
    <section className="directory-band">
      <DirectoryArt variant="sources" />
      <div className="md:max-w-[64%]">
        {!name && (
          <p className="mb-3 text-sm">
            <Link href="/catalog" className="text-[var(--crest-wave)] underline underline-offset-2">
              The full catalog
            </Link>
          </p>
        )}
        <p className="directory-label">{name ? 'Where to source' : 'The sourcing index'} · ranked by evidence tier</p>
        <h1 className="wrap-anywhere">
          {name ? name + ' sources,' : 'Every source we rank,'}{' '}
          <span className="block text-balance text-[var(--crest-wave)]">
            {name ? 'tiered by what backs the claim' : 'and what stands behind it'}
          </span>
        </h1>
        <p className="max-w-2xl leading-relaxed text-ink-muted">
          AmericanPeptide sells nothing. We rank vendors by the documentation they publish. A website check
          records what we could confirm on that date. Only a dated certificate
          matching the lot can support a purity claim for that lot. See{' '}
          <Link href="/methodology" className="text-[var(--crest-wave)] underline underline-offset-2">
            the Standard
          </Link>
          .
        </p>
        <p className="mt-4 border-l-2 border-[var(--crest-coral)] pl-3 text-sm leading-relaxed">{note}</p>
        {children}
      </div>
    </section>
  )
}
