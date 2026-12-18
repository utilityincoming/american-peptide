import Link from 'next/link'
import { curatedPairHref } from '@/lib/comparisons'
import { incretins } from '@/lib/incretins'
import { reconcileCompoundSources } from '@/lib/evidence/from-vendors'
import { hasSourcingPage, isAffiliate, vendorHref, vendorRel } from '@/lib/vendors'

export default function IncretinOverview({ current }: { current: typeof incretins[number] }) {
  const top = reconcileCompoundSources(current.slug).sources[0]
  const peers = incretins.filter(item => item.slug !== current.slug)
  const link = 'text-accent underline underline-offset-2'
  return (
    <section aria-labelledby="how-it-compares" className="bg-surface">
      <div className="mx-auto max-w-6xl space-y-3 text-small">
        <h2 className="text-h2" id="how-it-compares">How it compares</h2>
        <p>The trials below used different populations and analyses. For a direct comparison, see <Link className={link} href="/compare/semaglutide-vs-tirzepatide">semaglutide vs tirzepatide in SURMOUNT-5</Link>.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <caption className="sr-only">Receptor targets, mean weight changes and FDA status by compound</caption>
            <thead><tr>
              {['Compound and receptors', 'Mean weight change', 'FDA status'].map(label =>
                <th key={label} scope="col" className="py-2 pr-4 font-medium">{label}</th>)}
            </tr></thead>
            <tbody>
              {[current, ...peers].map(item => {
                const other = item === current ? peers[0] : current
                const href = curatedPairHref([item.slug, other.slug])
                const cell = (text: string) => href ? (
                  <Link className={link + ' inline-flex min-h-11 items-center'} href={href}>{text}<span className="sr-only"> — compare {item.name} with {other.name}</span></Link>
                ) : text
                return (
                  <tr key={item.slug} className="border-t border-hairline align-top">
                    <th scope="row" className="py-2 pr-4 font-medium">{cell(`${item.name} · ${item.receptors}`)}</th>
                    <td className="py-2 pr-4">{cell(item.trial)}</td>
                    <td className="py-2">{cell(item.status)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {top && (
          <div className="rounded-md border border-hairline bg-fill p-3">
            <h2 className="text-h2" id="source-overview">Where to source · Research use only</h2>
            <p>Match the batch-specific COA to the lot, check HPLC purity and confirm identity by mass spectrometry. <Link className={link} href="/tools/coa-decoder">How to check a COA</Link>
              {hasSourcingPage(current.slug) && <> · <Link className={link} href={'/sources/' + current.slug}>{current.sourceLabel}</Link></>}
            </p>
            <p>Top-ranked supplier · <a className={link} href={vendorHref(top.vendor, current.slug)} target="_blank" rel={vendorRel(top.vendor)}>{top.vendor.name}</a>
              {top.featured && ' · Featured partner (paid)'}{isAffiliate(top.vendor) && ' · We may earn an affiliate commission.'}</p>
          </div>
        )}
      </div>
    </section>
  )
}
