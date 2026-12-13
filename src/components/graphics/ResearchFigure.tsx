import { analyses, strategyLabels } from '@/lib/estimands'
import { incretins } from '@/lib/incretins'
import FigureDownloads from './FigureDownloads'

const mint = 'var(--gfx-accent)'
const muted = 'var(--gfx-muted)'
const targets = ['GLP-1R', 'GIP-R', 'GCGR']

// The displayed trial chart is also the download source.
export default function ResearchFigure({ kind }: { kind: 'trials' | 'receptors' }) {
  const trials = kind === 'trials'
  const title = trials ? 'Mean change in body weight' : 'Receptor activity across three incretins'
  const note = trials
    ? 'Separate trials with different populations and estimands. These results are not head-to-head comparisons.'
    : 'Filled circles indicate receptor activation. Symbols do not represent potency or clinical efficacy.'

  return (
    <FigureDownloads visible={trials} name={`incretin-${kind}`} label={trials ? 'trial chart' : 'receptor comparison'}>
      <svg viewBox="0 0 780 520" width="780" height="520" className="text-small" role="img"
        fontFamily="Arial, sans-serif" fill="var(--gfx-ink)">
        <title>{title}</title>
        <desc>{note}</desc>
        <metadata>Graphic by AmericanPeptide.com · CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/</metadata>
        <rect width="780" height="520" fill="var(--panel)"/>
        <g transform="translate(16 15)">
          <path d="M0 14L10 2L20 14" fill="none" stroke={mint} strokeWidth="2"/>
          {[0,10,20].map(cx => <circle key={cx} cx={cx} cy={cx === 10 ? 2 : 14} r="3" fill={mint}/>)}
          <text x="30" y="14" fontWeight="600">AmericanPeptide</text>
          <text x="744" y="14" textAnchor="end" fill={muted}>Research use only</text>
        </g>
        <text x="16" y="62" fontWeight="600">{title}</text>
        {trials ? <>
          <text x="16" y="89" fill={muted}>Percent change from baseline</text>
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
            <text x="16" y="28" fontWeight="600">{t.name}</text>
            {trials ? <>
              <text x="16" y="54">{t.study} · {t.arm} · {t.weeks} weeks</text>
              <text x="16" y="78" fill={muted}>{strategyLabels[t.strategy]}</text>
              {[t.placebo, t.change].map((value, j) => (
                <g key={j} transform={`translate(0 ${32 + j * 36})`} fill={j ? mint : 'var(--gfx-ink)'}>
                  <text x="265" y="5">{j ? 'Active' : 'Placebo'}</text>
                  <text x="385" y="5" fontWeight="600" textAnchor="end">{String(value).replace('-', '−')}%</text>
                  <rect x={745 + value * 11} y="-7" width={Math.abs(value) * 11} height="14" rx="2"/>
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
        <text x="16" y="431">{note}</text>
        {trials ? incretins.map((t, i) => (
          <g key={t.slug} transform={`translate(${16 + i * 250} 468)`} fill={muted}>
            <text>{t.study} · PMID {analyses[t.slug].pmid}</text>
            <text y="22">{analyses[t.slug].nct}</text>
          </g>
        )) : (
          <text x="16" y="477" fill={muted}>americanpeptide.com/compare/semaglutide-vs-tirzepatide</text>
        )}
      </svg>
    </FigureDownloads>
  )
}
