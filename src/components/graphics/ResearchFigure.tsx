import { analyses, percent, trialRows } from '@/lib/estimands'
import { incretins } from '@/lib/incretins'
import FigureDownloads from './FigureDownloads'

const mint = 'var(--gfx-accent)'
const muted = 'var(--gfx-muted)'
const targets = ['GLP-1R', 'GIP-R', 'GCGR']

// Download-only artwork. The page uses compact panels.
export default function ResearchFigure({ kind }: { kind: 'trials' | 'receptors' }) {
  const trials = kind === 'trials'
  const title = trials ? 'Mean change in body weight' : 'Receptor activity across three incretins'
  const note = trials
    ? 'Separate trial populations and analysis methods limit comparisons between compounds.'
    : 'Filled circles indicate receptor activation. Symbols do not represent potency or clinical efficacy.'

  return (
    <FigureDownloads name={`incretin-${kind}`} label={trials ? 'trial chart' : 'receptor comparison'}>
      <svg viewBox="0 0 780 520" width="1200" height="800" className="text-small" role="img"
        fontFamily="Arial, sans-serif" fill="var(--gfx-ink)">
        <title>{title}</title>
        <desc>{note}</desc>
        <rect width="780" height="520" fill="var(--panel)"/>
        <g transform="translate(16 15)">
          <path d="M0 14L10 2L20 14" fill="none" stroke={mint} strokeWidth="2"/>
          {[0,10,20].map(cx => <circle key={cx} cx={cx} cy={cx === 10 ? 2 : 14} r="3" fill={mint}/>)}
          <text x="30" y="14" fontWeight="600">AmericanPeptide</text>
          <text x="744" y="14" textAnchor="end" fill={muted}>Research use only</text>
        </g>
        <text x="16" y="62" fontSize="22" fontWeight="600">{title}</text>
        {trials ? <>
          <text x="16" y="89" fill={muted}>Mean change from baseline (%)</text>
          {[30,20,10,0].map(n => (
            <g key={n} transform={`translate(${745 - n * 11} 89)`}>
              <text textAnchor="middle" fill={muted}>{n ? '−' + n : 0}%</text>
              <path d="M0 11V311" stroke={n ? 'var(--gfx-grid)' : muted}/>
            </g>
          ))}
        </> : targets.map((target, i) => (
          <text key={target} x={400 + i * 145} y="89" textAnchor="middle" fill={mint}>{target}</text>
        ))}
        {incretins.map((t, i) => (
          <g key={t.slug} transform={`translate(0 ${100 + i * 100})`}>
            <path d="M16 0H760" stroke="var(--gfx-grid)"/>
            <text x="16" y="28" fontSize="16" fontWeight="600">{t.name}</text>
            {trials ? <>
              <text x="16" y="54">{analyses[t.slug].trial}</text>
              <text x="16" y="78" fill={muted}>{t.arm} · {t.weeks} weeks</text>
              {trialRows(t).map(({ label, value }, j) => (
                <g key={label} transform={`translate(0 ${21 + j * 29})`} fill={j === 2 ? 'var(--gfx-ink)' : mint}>
                  <text x="154" y="5">{label.replace(' estimand', '')}</text>
                  <text x="395" y="5" fontWeight="600" textAnchor="end">{percent(value)}</text>
                  <rect x={745 + value * 11} y="-6" width={Math.abs(value) * 11} height="12" rx="1"
                    fill={j === 2 ? muted : j === 1 ? 'none' : mint} stroke={j === 1 ? mint : 'none'}/>
                  {j === 1 && (
                    <path stroke={mint} strokeWidth="2" d={Array.from({ length: Math.floor(Math.abs(value) * 11 / 7) },
                      (_, k) => `M${744 - k * 7} -6l-6 12`).join('')} />
                  )}
                </g>
              ))}
            </> : <>
              <text x="16" y="54">{t.receptors}</text>
              <text x="16" y="78" fill={muted}>americanpeptide.com/catalog/{t.slug}</text>
              {targets.map((target, j) => (
                <circle key={target} cx={400 + j * 145} cy="50" r="16" strokeWidth="2"
                  stroke={t.targets.includes(target) ? mint : muted} fill={t.targets.includes(target) ? mint : 'none'}/>
              ))}
            </>}
          </g>
        ))}
        <path d="M16 400H760" stroke="var(--gfx-grid)"/>
        <text x="16" y="425" fontWeight="600">{note}</text>
        {trials && <text x="16" y="446" fill={muted}>Solid bars show efficacy estimates. Stripes show treatment-regimen estimates. Gray bars show placebo.</text>}
        {trials ? incretins.map((t, i) => (
          <g key={t.slug} transform={`translate(${16 + i * 250} 468)`} fill={muted}>
            <text>{`${analyses[t.slug].trial} · PMID ${analyses[t.slug].pmid}`}</text>
            <text y="22">{analyses[t.slug].nct}</text>
          </g>
        )) : (
          <text x="16" y="477" fill={muted}>americanpeptide.com/compare/semaglutide-vs-tirzepatide</text>
        )}
      </svg>
    </FigureDownloads>
  )
}
