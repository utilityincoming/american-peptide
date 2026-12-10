import type { Metadata } from 'next'
import Link from 'next/link'
import { AlertCircle, ChevronRight } from 'lucide-react'
import SourcingCard from '@/components/SourcingCard'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'

const SITE = 'https://americanpeptide.com'

export const metadata: Metadata = {
  title: 'Longevity & Mitochondrial Peptides',
  description:
    'Research reference for longevity and mitochondrial peptides — MOTS-c, SS-31 (elamipretide), Epitalon, NAD+, and 5-amino-1MQ. Mechanisms spanning mitochondrial signaling, AMPK, cardiolipin, and NAD+ biology.',
  alternates: { canonical: `${SITE}/longevity-peptides` },
  keywords: [
    'longevity peptides',
    'MOTS-c research',
    'SS-31 elamipretide',
    'Epitalon research',
    'mitochondrial peptides',
    'anti-aging peptides research',
    'NAD+ peptide',
    '5-amino-1MQ',
    'aging biology peptides',
  ],
  openGraph: {
    images: [SITE_SHARE_IMAGE],
    title: 'Longevity & Mitochondrial Peptides Research Guide',
    description: 'MOTS-c, SS-31, Epitalon, NAD+, 5-amino-1MQ — mechanisms, evidence quality, and the three axes of longevity peptide research.',
    url: `${SITE}/longevity-peptides`,
    type: 'article',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Longevity Peptides Research Guide | AmericanPeptide.com',
    description: 'MOTS-c, SS-31, Epitalon, NAD+, 5-amino-1MQ — mechanisms and evidence quality across three axes of longevity research.',
  },
}

const AXES = [
  {
    label: 'Mitochondrial signaling',
    color: 'var(--hue-green)',
    desc: 'Peptides encoded by or targeted at mitochondria — regulating energy metabolism as retrograde signals from the organelle to the cell.',
    peptides: ['MOTS-c (mitochondria-derived, AMPK)', 'SS-31 / elamipretide (cardiolipin stabilization)'],
  },
  {
    label: 'NAD⁺ economy',
    color: 'var(--accent-indigo)',
    desc: 'Compounds studied for preserving or restoring the NAD⁺ redox cofactor, which declines with age and gates sirtuin and PARP activity.',
    peptides: ['NAD⁺ (research reagent, direct supplementation)', '5-amino-1MQ (NNMT inhibitor, indirect route)'],
  },
  {
    label: 'Pineal / telomere axis',
    color: 'var(--hue-pink)',
    desc: 'Peptides derived from or studied in the context of the pineal gland and telomere maintenance — circadian regulation and cellular aging markers.',
    peptides: ['Epitalon (reported telomerase activity, circadian gene expression — preclinical)'],
  },
]

const COMPOUNDS = [
  {
    slug: 'mots-c',
    name: 'MOTS-c',
    axis: 'Mitochondrial signaling',
    mechanism: 'AMPK activation; folate–methionine cycle modulation',
    evidence: 'Preclinical',
    color: 'var(--hue-green)',
    note: 'Unique: encoded in mitochondrial DNA (12S rRNA region) rather than the nuclear genome. AMPK activation proposed as a retrograde stress signal from mitochondrion to cell. Declines with age.',
  },
  {
    slug: 'ss-31',
    name: 'SS-31 / Elamipretide',
    axis: 'Mitochondrial signaling',
    mechanism: 'Cardiolipin binding; ETC efficiency',
    evidence: 'Clinical trials',
    color: 'var(--hue-green)',
    note: 'Most clinically advanced compound in this cluster. Tetrapeptide that concentrates in the inner mitochondrial membrane and binds cardiolipin. Trials in primary mitochondrial myopathy, Barth syndrome, and heart failure. Not FDA-approved.',
  },
  {
    slug: 'epitalon',
    name: 'Epitalon',
    axis: 'Pineal / telomere',
    mechanism: 'Reported telomerase induction (cell culture); melatonin synthesis and circadian gene expression (preclinical models)',
    evidence: 'Preclinical (concentrated)',
    color: 'var(--hue-pink)',
    note: 'Tetrapeptide (Ala-Glu-Asp-Gly) designed from the pineal extract epithalamin. The 2003 telomerase report is from the originating group; a 2025 cell-culture study replicated telomere lengthening in vitro, including via ALT in cancer lines. Lifespan data remain single-tradition. No large human trials.',
  },
  {
    slug: 'nad-plus',
    name: 'NAD⁺',
    axis: 'NAD⁺ economy',
    mechanism: 'Redox cofactor; sirtuin and PARP substrate',
    evidence: 'Preclinical + early clinical',
    color: 'var(--accent-indigo)',
    note: 'Catalogued as a research reagent. Essential to oxidative phosphorylation and NAD⁺-dependent signaling. Plasma NAD⁺ declines with age. Direct supplementation vs precursor (NMN/NR) approaches are distinct strategies studied in parallel.',
  },
  {
    slug: '5-amino-1mq',
    name: '5-Amino-1MQ',
    axis: 'NAD⁺ economy',
    mechanism: 'NNMT inhibition → preserves SAM/methyl-donor pools and NAD⁺',
    evidence: 'Preclinical',
    color: 'var(--accent-indigo)',
    note: 'Small-molecule NNMT (nicotinamide N-methyltransferase) inhibitor — often catalogued alongside peptides. Inhibiting NNMT is studied as an indirect route to preserving NAD⁺ and methyl-donor availability. Distinct from direct NAD⁺ supplementation mechanistically.',
  },
]

const FAQS = [
  {
    q: 'What are longevity peptides?',
    a: 'Longevity peptides is an informal term for compounds studied in the context of aging biology — targeting mechanisms including mitochondrial function, cellular energy sensing (AMPK), NAD⁺ availability, senescence, and circadian/telomere biology. The compounds on this page span three distinct mechanistic axes: mitochondrial signaling (MOTS-c, SS-31), NAD⁺ economy (NAD⁺, 5-amino-1MQ), and pineal/telomere biology (Epitalon). They share a research interest in aging hallmarks but have unrelated receptor targets and mechanisms.',
  },
  {
    q: 'What is MOTS-c and why is it unusual?',
    a: 'MOTS-c is a 16-amino-acid peptide encoded within the mitochondrial 12S rRNA gene — meaning it is produced by mitochondrial DNA, not the nuclear genome. This makes it a "mitochondria-derived peptide" (MDP), one of a small family of organelle-produced signaling molecules. It is studied for AMPK activation and metabolic effects, with expression declining with age. Most peptides in pharmacological research are encoded by the nuclear genome; MOTS-c\'s mitochondrial origin is its defining unusual feature.',
  },
  {
    q: 'How does SS-31 differ from MOTS-c?',
    a: 'They operate through entirely different mechanisms. MOTS-c is mitochondria-derived and acts systemically via AMPK. SS-31 (elamipretide) is a synthetic tetrapeptide that physically concentrates in the inner mitochondrial membrane and binds cardiolipin — a structural phospholipid essential to electron-transport-chain efficiency. SS-31 is also more clinically advanced, with ongoing and completed trials in mitochondrial myopathy, Barth syndrome, and heart failure.',
  },
  {
    q: 'What is the difference between NAD⁺ supplementation and 5-amino-1MQ?',
    a: 'NAD⁺ is the cofactor itself — studied by direct administration or via precursors (NMN, NR). 5-amino-1MQ is an NNMT inhibitor: it blocks nicotinamide N-methyltransferase, an enzyme that consumes NAD⁺ precursors and methyl donors. The indirect route of NNMT inhibition is proposed to preserve endogenous NAD⁺ and methyl-donor (SAM) pools simultaneously. The two approaches are mechanistically distinct routes to the same endpoint.',
  },
  {
    q: 'How reliable is the evidence for Epitalon\'s telomere effects?',
    a: 'The original telomerase report is Khavinson, Bondarev, and Butyugov (2003): telomerase activity and about 33% longer mean telomeres in human fetal fibroblasts. A 2025 study from another laboratory reported telomere lengthening in normal human cell lines via hTERT, and in breast-cancer lines via alternative lengthening of telomeres; that paper later issued a figure correction, and the work is cell culture only. Mouse lifespan results — unchanged mean lifespan, a modest rise in maximum lifespan — still come from one research tradition and have not been independently repeated. There are no large human trials.',
  },
  {
    q: 'Are any longevity peptides FDA-approved?',
    a: 'None of the compounds on this page are FDA-approved for anti-aging indications. SS-31 (elamipretide) has the most advanced clinical profile: it received FDA accelerated approval in 2025 (Forzinity) for one defined mitochondrial disease, Barth syndrome, but not for any aging indication. Longevity endpoints are among the hardest to validate in controlled trials (long timelines, complex endpoints), which is why approved evidence in this area remains limited.',
  },
]

export default function LongevityPage() {
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    headline: 'Longevity & Mitochondrial Peptides: Mechanisms and Research Guide',
    description: 'Research reference across three axes of longevity peptide research: mitochondrial signaling, NAD⁺ economy, and pineal/telomere biology.',
    url: `${SITE}/longevity-peptides`,
    isPartOf: { '@type': 'WebSite', name: 'AmericanPeptide.com', url: SITE },
    about: COMPOUNDS.map((c) => ({ '@type': 'MolecularEntity', name: c.name })),
    audience: { '@type': 'Audience', audienceType: 'Researchers' },
  }
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
      { '@type': 'ListItem', position: 2, name: 'Longevity Peptides', item: `${SITE}/longevity-peptides` },
    ],
  }
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }

  return (
    <div className="min-h-screen bg-surface text-ink">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      <header className="flex items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <Link href="/" className="text-sm text-ink-subtle hover:text-ink transition-colors">Home</Link>
        <span className="text-ink-subtle">/</span>
        <span className="text-sm font-medium truncate">Longevity Peptides</span>
      </header>

      <section className="relative overflow-hidden border-b border-hairline px-6 py-16 md:px-10">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-40"
          style={{ backgroundImage: 'radial-gradient(circle, rgba(126,224,181,0.08) 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
        <div className="relative mx-auto max-w-4xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#818CF8]/25 bg-[#818CF8]/[0.08] px-3.5 py-1 text-[11px] font-medium text-accent-indigo">
            Longevity &amp; Mitochondrial · 3 research axes · 5 compounds
          </div>
          <h1 className="mb-4 text-4xl font-bold leading-[1.1] tracking-tight md:text-5xl">
            Longevity &amp; Mitochondrial
            <br />
            <span className="bg-gradient-to-r from-[var(--accent-indigo)] to-[var(--hue-pink)] bg-clip-text text-transparent">
              Peptide Research
            </span>
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-subtle md:text-base">
            Compounds studied across three distinct axes of aging biology —
            mitochondrial signaling (MOTS-c, SS-31), NAD⁺ economy (NAD⁺, 5-amino-1MQ),
            and pineal biology (Epitalon). Unrelated mechanisms grouped by shared research context.
          </p>
          <p className="mt-3 text-xs text-ink/60">Research reference only. Not medical advice.</p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-6 py-12 md:px-10">
        <div className="grid gap-16 lg:grid-cols-[1fr_280px]">
          <div className="space-y-16">

            <section>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">Three mechanistic axes</h2>
              <p className="mb-6 text-xs text-ink-subtle">These compounds share a research context but have unrelated receptor targets</p>
              <div className="grid gap-4 sm:grid-cols-3">
                {AXES.map((a) => (
                  <div key={a.label} className="rounded-xl border border-hairline bg-fill p-5"
                    style={{ borderTopColor: a.color, borderTopWidth: 2 }}>
                    <p className="mb-2 text-sm font-semibold" style={{ color: a.color }}>{a.label}</p>
                    <p className="mb-4 text-xs leading-relaxed text-ink-subtle">{a.desc}</p>
                    <ul className="space-y-1">
                      {a.peptides.map((p) => (
                        <li key={p} className="flex gap-2 text-xs text-ink-subtle">
                          <span className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${a.color} 50%, transparent)` }} />{p}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h2 className="mb-5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">Compound profiles</h2>
              <div className="space-y-4">
                {COMPOUNDS.map((c) => (
                  <Link key={c.slug} href={`/catalog/${c.slug}`}
                    className="group flex flex-col gap-2 rounded-xl border border-hairline bg-fill p-5 transition-colors hover:border-hairline-strong hover:bg-fill-strong">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold group-hover:text-accent transition-colors" style={{ color: c.color }}>{c.name}</p>
                        <p className="text-xs text-ink-subtle">{c.axis}</p>
                      </div>
                      <div className="flex flex-wrap gap-2 text-[10px]">
                        <span className="rounded-full bg-fill-strong px-2 py-0.5 text-ink-subtle">{c.evidence}</span>
                      </div>
                    </div>
                    <p className="text-xs font-medium text-ink-subtle">Mechanism: <span className="text-ink-subtle font-normal">{c.mechanism}</span></p>
                    <p className="text-xs leading-relaxed text-ink-subtle">{c.note}</p>
                  </Link>
                ))}
              </div>
            </section>

            <section>
              <h2 className="mb-6 text-xs font-semibold uppercase tracking-wider text-ink-subtle">Frequently asked questions</h2>
              <div className="space-y-5">
                {FAQS.map((f) => (
                  <div key={f.q} className="rounded-xl border border-hairline bg-fill p-5">
                    <p className="mb-2 text-sm font-semibold text-ink/90">{f.q}</p>
                    <p className="text-sm leading-relaxed text-ink-subtle">{f.a}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="flex gap-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-5">
              <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-400" />
              <p className="text-xs leading-relaxed text-ink-subtle">
                <strong className="text-ink/60">Research reference only.</strong> None of these compounds are FDA-approved for anti-aging indications.
                Evidence quality varies — SS-31 has clinical-trial data; Epitalon has concentrated preclinical data with limited independent replication.
                Nothing here constitutes medical advice.
              </p>
            </section>
          </div>

          <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-xl border border-hairline bg-fill p-5">
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">Catalog entries</p>
              {COMPOUNDS.map((c) => (
                <Link key={c.slug} href={`/catalog/${c.slug}`}
                  className="group flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors hover:bg-fill-strong">
                  <div>
                    <p className="text-sm font-medium group-hover:text-accent transition-colors" style={{ color: c.color }}>{c.name}</p>
                    <p className="text-xs text-ink-subtle">{c.axis}</p>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-ink-subtle group-hover:text-accent" />
                </Link>
              ))}
            </div>

            <div className="rounded-xl border border-hairline bg-fill p-5">
              <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">Related</p>
              {[
                { href: '/research-areas/longevity-aging', label: 'Longevity & Aging', sub: 'Research area guide' },
                { href: '/research-areas/mitochondrial', label: 'Mitochondrial & Bioenergetics', sub: 'Research area guide' },
                { href: '/catalog/category/longevity', label: 'Longevity category', sub: 'Full catalog' },
                { href: '/catalog/category/mitochondrial', label: 'Mitochondrial category', sub: 'Full catalog' },
                { href: '/learn/evidence-hierarchy', label: 'Reading the evidence', sub: 'Trial quality guide' },
              ].map((l) => (
                <Link key={l.href} href={l.href}
                  className="group flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors hover:bg-fill-strong">
                  <div>
                    <p className="text-sm font-medium text-ink/70 group-hover:text-ink">{l.label}</p>
                    <p className="text-xs text-ink-subtle">{l.sub}</p>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-ink-subtle group-hover:text-ink-subtle" />
                </Link>
              ))}
            </div>

            {/* Where to source — trust-ranked directory (hidden on the app build) */}
            <SourcingCard slugs={['mots-c', 'epitalon', 'ss-31', '5-amino-1mq', 'nad-plus']} accent="var(--accent-indigo)" />
          </aside>
        </div>
      </div>
    </div>
  )
}
