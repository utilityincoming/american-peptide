import {
  certificateCaveat, signalEvidence, TRUST_RUBRIC, type TrustSignalKey, type Vendor,
} from '@/lib/vendors'

type PolicyNote = { credited: boolean, exclusion?: string, reason: string, url?: string }
type PolicyKey = 'reshipPolicy' | 'refundPolicy'

// These links are reading aids. The dated supplier record alone determines points.
// Keep inaccessible pages out of the direct-source column.
const policies: Record<string, Partial<Record<PolicyKey, PolicyNote>>> = {
  'biolongevity-labs': {
    reshipPolicy: {
      credited: true,
      reason: 'The supplier promises replacement when the carrier confirms non-delivery.',
      url: 'https://biolongevitylabs.com/faqs',
    },
    refundPolicy: {
      credited: false,
      exclusion: 'Returns excluded',
      reason: 'The supplier excludes shipped research compounds from returns.',
      url: 'https://biolongevitylabs.com/faqs',
    },
  },
  'paramount-peptides': {
    reshipPolicy: {
      credited: false,
      reason: 'The supplier describes a claims process without guaranteeing replacement.',
      url: 'https://paramountpeptides.com/return-refund-policy/',
    },
    refundPolicy: {
      credited: true,
      reason: 'The policy allows refunds for eligible claims after review.',
      url: 'https://paramountpeptides.com/return-refund-policy/',
    },
  },
  'absim-peptides': {
    reshipPolicy: {
      credited: false,
      reason: 'The supplier record lists a carrier claim process without a reship guarantee.',
    },
    refundPolicy: {
      credited: true,
      reason: 'The record describes a seven-day window for documented order problems. We could not recheck the policy page.',
    },
  },
}

function explain(v: Vendor, key: TrustSignalKey) {
  const report = v.sourceReview?.certificatesChecked ? v.sourceReview.lotReport : undefined
  const credited = v.trust[key]
  const status = signalEvidence(v, key)
  if (key === 'refundPolicy' || key === 'reshipPolicy') {
    const note = policies[v.id]?.[key]
    if (note && note.credited === credited) {
      return { ...note, status: credited ? status : (note.exclusion ?? 'No qualifying guarantee') }
    }
    return { status, reason: credited ? 'The record lists a qualifying policy.' : 'No qualifying policy is recorded.' }
  }
  if (!credited) {
    return {
      status,
      reason: {
        thirdPartyTested: 'The record does not establish testing by an outside laboratory.',
        coaOnFile: 'No available certificate is documented.',
        perBatchTesting: 'A product listing alone cannot establish a match to a specific lot.',
      }[key],
    }
  }
  return {
    status,
    url: key === 'coaOnFile' && report ? report.url : v.coaUrl,
    reason: {
      thirdPartyTested: report
        ? `${report.lab} appears on one report. We have not established independent testing across the catalog.`
        : v.trust.namedLab
          ? `The supplier names ${v.trust.namedLab} as its outside laboratory.`
          : 'The supplier reports outside testing. The record names no laboratory.',
      coaOnFile: report ? `Report ${report.code} matches lot ${report.lot}.` : 'The supplier reports that certificates are available.',
      perBatchTesting: 'The supplier reports testing each batch separately.',
    }[key],
  }
}

export default function ScoreEvidence({ vendor, profile = false }: { vendor: Vendor, profile?: boolean }) {
  const Heading = profile ? 'h2' : 'h3'
  const gaps = TRUST_RUBRIC.filter(row => !vendor.trust[row.key])
  const title = `score-${vendor.id}`
  return (
    <section aria-labelledby={title} className="mb-6 rounded-xl border border-hairline bg-fill p-4 md:p-6">
      <Heading id={title} tabIndex={-1} className="scroll-mt-24 text-xl font-semibold tracking-tight">
        Evidence behind the score · {vendor.name}
      </Heading>
      <p className="mt-2 text-sm leading-relaxed text-ink-subtle">
        {vendor.sourceReview ? <>Supplier review <time>{vendor.sourceReview.checkedAt}</time></> : 'Review date unavailable'}
        {' · '}{certificateCaveat(vendor) || 'Certificate reviewed'}
      </p>
      <p className="mt-2 text-sm leading-relaxed">
        Points reflect what the supplier publishes. A claim can earn all available points before a certificate is checked.
        Source links open current pages, which may have changed since the review.
      </p>
      <dl className="my-4 divide-y divide-hairline border-y border-hairline">
        {TRUST_RUBRIC.map(({ key, pts, label }) => {
          const { status, reason, url } = explain(vendor, key)
          const earned = vendor.trust[key] ? pts : 0
          return (
            <div key={key} className="grid gap-2 py-4 md:grid-cols-[13rem_1fr_9rem] md:gap-5">
              <dt className="flex justify-between gap-2 font-medium md:block">
                {label}
                <span className="block shrink-0 text-sm tabular-nums md:mt-1">
                  {earned} / {pts} pts
                </span>
              </dt>
              <dd className="text-sm leading-relaxed">
                <span className={earned ? 'text-accent' : 'font-semibold'}>{status}</span>
                <p className="text-ink-subtle">{reason}</p>
              </dd>
              <dd className="text-sm">
                {url ? (
                  <a href={url} target="_blank" rel="noopener" className="inline-flex min-h-8 items-center text-accent underline underline-offset-4">
                    {key === 'refundPolicy' || key === 'reshipPolicy' ? 'Policy source' : 'COA lookup'} ↗
                  </a>
                ) : (
                  <span className="text-xs text-ink-subtle">No direct source linked</span>
                )}
              </dd>
            </div>
          )
        })}
      </dl>
      <p className="text-sm leading-relaxed">
        <strong>Points withheld</strong> · {gaps.length
          ? gaps.map(row => `${row.label} (${row.pts})`).join(' · ')
          : 'None'}
      </p>
      <a href={profile ? '/us-peptides#vendor-comparison' : '#vendor-comparison'} className="mt-3 inline-flex min-h-8 items-center text-sm text-accent underline underline-offset-4">
        {profile ? 'Compare all suppliers →' : 'Back to comparison ↑'}
      </a>
    </section>
  )
}
