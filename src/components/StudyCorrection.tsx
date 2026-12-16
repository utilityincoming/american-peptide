import { correctionReview } from '@/lib/correction-reviews'

export default function StudyCorrection({ pmid }: { pmid: string }) {
  const review = correctionReview(pmid)
  if (!review) return null
  return (
    <p className="my-3 border-l-2 border-accent pl-3 text-sm leading-relaxed text-ink-muted">
      {review.href ? (
        <a href={review.href} className="font-semibold text-accent underline underline-offset-2">
          Correction{review.notice && ' · PMID ' + review.notice} ↗
        </a>
      ) : <strong>Correction</strong>}{' '}
      {review.summary}
    </p>
  )
}
