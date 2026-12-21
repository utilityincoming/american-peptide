import Link from 'next/link'
import { getPeptideBySlug } from '@/lib/peptides'
import { referenceGroups } from '@/lib/reference-profiles'

export default function ReferenceProfiles({ category }: { category?: string }) {
  const groups = referenceGroups.filter(group => !category || group.category === category)
  if (!groups.length) return null

  return (
    <section id="reference-profiles" aria-labelledby="reference-heading" className="mb-12 scroll-mt-24">
      <h2 id="reference-heading" className="text-xl font-semibold tracking-tight">Additional reference profiles</h2>
      <p className="mt-2 text-sm text-ink-muted">
        These records cover related compounds outside the curated catalog. Each profile links to its research sources.
      </p>
      <div className={category ? 'mt-4' : 'mt-5 grid gap-5 md:grid-cols-3'}>
        {groups.map(group => (
          <div key={group.label} className="rounded-xl border border-hairline bg-fill p-4">
            <h3 className="font-medium">{group.label}</h3>
            <ul className="mt-2 divide-y divide-hairline">
              {group.slugs.map(slug => (
                <li key={slug}>
                  <Link prefetch={false} href={'/catalog/' + slug} className="inline-flex min-h-11 items-center text-sm text-accent hover:underline">
                    {getPeptideBySlug(slug)!.name}{slug === 'orforglipron' && ' (small molecule)'}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
