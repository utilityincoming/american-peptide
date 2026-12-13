import { analyses, strategyLabels } from '@/lib/estimands'
import { incretins } from '@/lib/incretins'
import FigureDownloads from './FigureDownloads'

const mint = '#7EE0B5'
const muted = '#B9CAC4'
const targets = ['GLP-1R', 'GIP-R', 'GCGR']

// Standalone artwork uses explicit paints and a system font in both formats.
export default function ResearchFigure({ kind }: { kind: 'trials' | 'receptors' }) {
  const trials = kind === 'trials'
  const title = trials ? 'Mean change in body weight' : 'Receptor activity across three incretins'
  const note = trials
    ? 'Separate trials with different populations and estimands. These results are not head-to-head comparisons.'
    : 'Filled circles indicate receptor activation. Symbols do not represent potency or clinical efficacy.'

  return (
    <FigureDownloads name={`incretin-${kind}`} label={trials ? 'trial chart' : 'receptor comparison'}>
      <svg viewBox="0 0 1200 800" width="1200" height="800" role="img"
        fontFamily="Arial, sans-serif" fill="#F4F8F6" fontSize="20">
        <title>{title}</title>
        <desc>{note}</desc>
        <metadata>Graphic by AmericanPeptide.com · CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/</metadata>
        <rect width="1200" height="800" fill="#101C18"/>
        <rect x="54" y="40" width="42" height="42" rx="10" fill={mint}/>
        <path d="M64 68L75 54L86 68" fill="none" stroke="#101C18" strokeWidth="3"/>
        {[64,75,86].map(cx => <circle key={cx} cx={cx} cy={cx === 75 ? 54 : 68} r="4" fill="#101C18"/>)}
        <text x="110" y="70" fontWeight="bold" fontSize="26">AmericanPeptide</text>
        <text x="1146" y="68" textAnchor="end" letterSpacing="3" fill={mint} fontSize="17">RESEARCH USE ONLY</text>
        <text x="54" y="149" fontSize="48" fontWeight="bold">{title}</text>
        {trials ? <>
          <text x="54" y="201" fill={muted}>Percent change from baseline</text>
          {[30,20,10,0].map(n => <text key={n} x={1130 - n * 16} y="201" textAnchor="middle" fill={muted}>
            {n ? '−' + n : 0}%
          </text>)}
        </> : targets.map((target, i) => (
          <text key={target} x={650 + i * 200} y="201" textAnchor="middle" fill={mint}>{target}</text>
        ))}
        {incretins.map((t, i) => (
          <g key={t.slug} transform={`translate(0 ${222 + i * 143})`}>
            <path d="M54 0H1146" stroke="#395149"/>
            <text x="54" y="42" fontSize="27" fontWeight="bold">{t.name}</text>
            {trials ? <>
              <text x="54" y="76">{t.study} · {t.arm} · {t.weeks} weeks</text>
              <text x="54" y="109" fill={muted} fontSize="18">{strategyLabels[t.strategy]}</text>
              {[30,20,10,0].map(n => <path key={n} d={`M${1130 - n * 16} 14v114`} stroke="#344840"/>)}
              {[t.change, t.placebo].map((value, j) => (
                <g key={j} transform={`translate(0 ${47 + j * 48})`} fill={j ? '#94CFFF' : mint}>
                  <text x="386" y="7">{j ? 'Placebo' : 'Active'}</text>
                  <text x="578" y="7" fontWeight="bold" textAnchor="end">{String(value).replace('-', '−')}%</text>
                  <rect x={1130 + value * 16} y="-10" width={Math.abs(value) * 16} height="20" rx="4"/>
                </g>
              ))}
            </> : <>
              <text x="54" y="76">{t.receptors}</text>
              <text x="54" y="109" fill={muted} fontSize="18">americanpeptide.com/catalog/{t.slug}</text>
              {targets.map((target, j) => (
                <circle key={target} cx={650 + j * 200} cy="70" r="22" strokeWidth="3"
                  stroke={t.targets.includes(target) ? mint : muted} fill={t.targets.includes(target) ? mint : 'none'}/>
              ))}
            </>}
          </g>
        ))}
        <path d="M54 651H1146" stroke="#395149"/>
        <text x="54" y="695">{note}</text>
        {trials ? incretins.map((t, i) => (
          <g key={t.slug} transform={`translate(${54 + i * 374} 735)`} fontSize="18" fill={muted}>
            <text>{t.study} · PMID {analyses[t.slug].pmid}</text>
            <text y="26">{analyses[t.slug].nct}</text>
          </g>
        )) : (
          <text x="54" y="742" fontSize="18" fill={muted}>americanpeptide.com/compare/semaglutide-vs-tirzepatide</text>
        )}
      </svg>
    </FigureDownloads>
  )
}
