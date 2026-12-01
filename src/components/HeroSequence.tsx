import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import SequencePropertyStrip from './SequencePropertyStrip'

export default function HeroSequence({ href, name, sequence }: {
  href: string
  name: string
  sequence: string
}) {
  return (
    <figure className="hero-sequence bench-panel min-w-0 overflow-hidden">
      <figcaption className="border-b border-hairline px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-semibold">{name} primary sequence</span>
        </div>
      </figcaption>
      <div className="p-4 sm:p-6"><SequencePropertyStrip sequence={sequence} /></div>
      <div className="border-t border-hairline px-4 py-3 sm:px-6">
        <Link href={href} className="inline-flex min-h-8 items-center gap-2 text-sm font-medium text-accent underline underline-offset-4">
          Read the {name} monograph
          <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
        </Link>
      </div>
    </figure>
  )
}
