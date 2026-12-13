import { incretinFor } from '@/lib/incretins'
import { ReceptorPanel } from './IncretinFigures'
import Image from 'next/image'
import type { CompoundRecord } from '@/lib/compound-record'
import { presentCompound } from '@/lib/compound-presenter'
import { atlasPath, diagramSources, type AtlasSlug } from '@/lib/atlas-figures'
import FigureDownloads from './FigureDownloads'

function mechanism(slug: AtlasSlug) {
  switch (slug) {
    case 'cjc-1295-no-dac':
      return ['Proposed GHRH receptor pathway for the no-DAC analog.', 'The identification study distinguishes the two forms. It did not test receptor activation or growth hormone release.']
    case 'semaglutide':
      return ['Semaglutide activates the GLP-1 receptor.', 'The filled symbol marks the target. Outlines show other receptors in this comparison.']
    case 'tirzepatide':
      return ['Tirzepatide activates GIP and GLP-1 receptors.', 'Filled symbols indicate targets. They do not imply equal potency.']
    case 'retatrutide':
      return ['Retatrutide activates GIP, GLP-1 and glucagon receptors.', 'The three targets describe receptor activity. Retatrutide remains investigational.']
    case 'cagrilintide':
      return ['Cagrilintide binds three amylin receptor subtypes and the calcitonin receptor.', 'The structures show receptor binding. They cannot determine the contribution of each target to weight change.']
    case 'aod-9604':
      return ['A mouse study reported increased beta-3 adrenergic receptor expression without direct activation by AOD-9604.', 'The dashed line marks a proposed indirect link. The mouse study cannot establish clinical benefit.']
    case 'semax':
      return ['BDNF and TrkB expression in the rat hippocampus.', 'The study measured neurotrophin signaling in rats. The diagram does not show direct receptor binding by Semax.']
    case 'selank':
      return ['GABA-related gene expression in cultured IMR-32 cells.', 'Gene expression is an indirect measure. Direct binding to a GABA receptor remains unconfirmed.']
    case 'dsip':
      return ['The proposed link between DSIP and sleep regulation remains unresolved.', 'The broken line represents an open research question. No specific DSIP receptor has been established.']
    case 'pt-141':
      return ['Bremelanotide activates melanocortin receptors including MC4R.', 'MC4R is one receptor target. The precise pathway connecting receptor activity to clinical outcomes remains uncertain.']
    case 'kpv':
      return ['PepT1 transports KPV into cells in intestinal models.', 'Cell and mouse studies examined inflammatory signaling. Human efficacy remains uncertain.']
    case 'bpc-157':
      return ['Cell studies link VEGFR2 signaling to vessel formation and FAK–paxillin signaling to tendon cell migration.', 'These proposed repair pathways come from cell and animal studies.']
    case 'tb-500':
      return ['LKKTETQ spans residues 17–23 of the 43-residue thymosin β4 protein.', 'The catalog describes the acetylated fragment. Studies of full-length thymosin β4 address a different molecule.']
    case 'ghk-cu':
      return ['The glycine–histidine–lysine tripeptide binds copper(II).', 'The arc represents binding to the peptide as a whole. Individual coordination bonds are omitted.']
    case 'mots-c':
      return ['The mitochondrial 12S rRNA region encodes MOTS-c. Preclinical studies report AMPK activation.', 'The arrow indicates genetic origin. The site of peptide synthesis is unspecified.']
    case 'epitalon':
      return ['Researchers studied the AEDG tetrapeptide in cultured cells for effects on telomerase and telomere length.', 'Results vary by cell type. Cell studies cannot establish an effect on human lifespan.']
    default: {
      const receptor = slug === 'ipamorelin' ? 'ghrelin receptor (GHS-R1a)' : 'GHRH receptor'
      return [`Activates the ${receptor} on pituitary cells, stimulating growth hormone release.`, 'Schematic pituitary cell membrane. The coral symbol represents the ligand, regardless of chain length.']
    }
  }
}

export function AtlasArtwork({ slug, kind, name }: { slug: AtlasSlug; kind: 'map' | 'mechanism'; name: string }) {
  const map = kind === 'map'
  const incretin = incretinFor(slug)
  const folder = atlasPath(slug)
  const asset = map ? 'map' : folder === '/graphics/gh' ? 'receptor' : 'mechanism'
  const label = map ? 'molecular map' : asset === 'receptor' ? 'receptor pathway' : 'mechanism diagram'
  const [description, caption] = map
    ? ['Heavy atom connectivity from PubChem.', slug === 'ghk-cu'
      ? 'PubChem depicts an anion. The formula and mass describe the neutral copper complex. Hydrogen atoms and coordination geometry are omitted.'
      : 'Connectivity only. Hydrogen atoms, bond order and stereochemistry are omitted.']
    : mechanism(slug)
  return (
    <figure className="mx-auto mb-5 max-w-[420px]" data-figure={incretin && !map ? 'receptors' : undefined}>
      <FigureDownloads portrait name={`${slug}-${asset}`} label={label} assetUrl={`${folder}/${slug}-${asset}.svg`}>
        {incretin && !map ? (
          <div className="bg-panel p-2"><ReceptorPanel compound={incretin} /></div>
        ) : (
          <Image unoptimized src={`${folder}/${slug}-${incretin ? 'thumb' : asset}.svg`}
            width={420} height={incretin ? 420 : 540}
            className={incretin ? 'h-52 w-full bg-[#fffcf4] object-contain sm:h-60' : 'h-auto w-full'}
            alt={`${name} · ${description}`} />
        )}
      </FigureDownloads>
      <figcaption className="border-t border-hairline pt-3 text-small leading-relaxed text-ink-muted">
        {caption}
        {!map && diagramSources(slug).map(({ label, href }) => (
          <a key={href} className="ml-1 inline-block text-accent underline" href={href}>{label}</a>
        ))}
      </figcaption>
    </figure>
  )
}

// Count each saved study once, including studies spanning two phases.
const phases = ['PHASE4', 'PHASE3', 'PHASE2', 'PHASE1', 'EARLY_PHASE1']
export function phaseRows(record: CompoundRecord) {
  const keys = record.trials.items.map(study => phases.find(key => study.phases.includes(key)) ?? 'NA')
  return ['PHASE1', 'PHASE2', 'PHASE3', 'PHASE4', 'NA'].map((key, i) => ({
    label: key === 'NA' ? 'Phase N/A' : `Phase ${i + 1}`,
    count: keys.filter(k => k === key || (i === 0 && k === 'EARLY_PHASE1')).length,
  }))
}

export function AtlasProfile({ record, compact = false }: { record: CompoundRecord; compact?: boolean }) {
  const rows = phaseRows(record)
  const studies = record.trials.items.length
  const citations = record.pmids.items.length
  const summary = rows.map(row => `${row.label} · ${row.count}`).join(', ')
  const scale = 232 / Math.max(8, ...rows.map(row => row.count))
  const ink = '#0c2942'
  const blue = '#006988'
  if (compact) {
    return (
      <div className="mt-2 text-xs tabular-nums text-ink-muted">
        {rows.filter(row => row.count).map(row => (
          <div key={row.label} className="flex items-center gap-2">
            <span className="w-16">{row.label}</span>
            <svg aria-hidden="true" viewBox="0 0 232 10" preserveAspectRatio="none" className="h-2 min-w-0 flex-1">
              <rect width="232" height="10" fill="currentColor" opacity=".15" />
              <rect width={scale * row.count} height="10" fill="var(--accent)" />
            </svg>
            {row.count}
          </div>
        ))}
        <svg aria-hidden="true" className="mt-2 h-auto w-full max-w-48" viewBox="0 0 200 19">
          {Array.from({ length: 40 }, (_, i) => (
            <circle key={i} cx={5 + i % 20 * 10} cy={5 + Math.floor(i / 20) * 9} r="3" fill="var(--accent)" opacity={i < citations ? 1 : 0.15} />
          ))}
        </svg>
      </div>
    )
  }
  const approval = presentCompound(record).spec.find(row => row.key === 'approvalStatus')!.display.split(' (')[0]
  return (
    <svg role="img" aria-label={`${record.name}, ${studies} saved studies. ${summary}. ${citations} saved citations. ${approval}.`}
      viewBox="0 0 420 540" width="420" height="540" className="h-auto w-full" fontFamily="Arial, sans-serif" fill={ink}>
      <title>{`${record.name} · Evidence profile`}</title>
      <rect width="420" height="540" fill="#def1f3" />
      <g fontSize="13" fill={blue} fontWeight="700">
        <text x="23" y="32">AMERICAN PEPTIDE</text>
        <text x="397" y="32" textAnchor="end">03 / EVIDENCE</text>
      </g>
      <path d="M23 47H397M23 293H397M23 479H397" stroke={blue} />
      <text x="23" y="87" fontFamily="Georgia, serif" fontSize={record.name.length > 16 ? 30 : 36}>{record.name}</text>
      <g fontSize="17" fontWeight="700">
        <text x="24" y="129">Saved study records</text>
        <text x="24" y="326">Saved PubMed citations</text>
      </g>
      <g fill={blue} fontSize="23" fontWeight="700" textAnchor="end">
        <text x="395" y="129">{studies}</text>
        <text x="395" y="326">{citations}</text>
      </g>
      {rows.map(({ label, count }, i) => (
        <g key={label} transform={`translate(24 ${160 + i * 28})`} fontSize="15">
          <text>{label}</text>
          <path d="M96 -5H328" stroke="#a8cbd1" />
          <rect x="96" y="-10" width={scale * count} height="10" rx="3" fill={blue} />
          <text x="370" textAnchor="end" fontWeight="700">{count}</text>
        </g>
      ))}
      {Array.from({ length: 40 }, (_, i) => (
        <circle key={i} cx={34 + i % 20 * 18.5} cy={350 + Math.floor(i / 20) * 18} r="5.4" fill={i < citations ? blue : '#adccd1'} />
      ))}
      <text x="23" y="398" fontSize="13">Bars show studies · One dot per citation, up to 40.</text>
      <rect x="23" y="419" width="374" height="42" rx="4" fill="#fffcf4" />
      <text x="35" y="445" fontSize="14" fontWeight="700" fill="#bd3443">US</text>
      <text x="71" y="445" fontSize="16" fontWeight="700">{approval}</text>
      <text x="23" y="502" fontSize="13">ClinicalTrials.gov {record.trials.retrieved} · PubMed {record.pmids.retrieved}</text>
      <text x="23" y="524" fontSize="12" fill={blue}>Research use only · AmericanPeptide.com</text>
    </svg>
  )
}

export function AtlasEvidence({ record }: { record: CompoundRecord }) {
  return (
    <figure className="mx-auto mb-5 max-w-[420px]">
      <FigureDownloads portrait name={`${record.slug}-evidence`} label="evidence profile">
        <AtlasProfile record={record} />
      </FigureDownloads>
      <figcaption className="border-t border-hairline pt-3 text-small leading-relaxed text-ink-muted">
        Counts reflect the <a className="text-accent underline" href="#specification">saved records</a>.
        A zero count can reflect search coverage. Registration does not establish efficacy.
      </figcaption>
    </figure>
  )
}
