import Link from 'next/link'
import SynthesisPipelineSvg from './SynthesisPipelineSvg'
import {
  ArrowRight,
  Cpu,
  FileCheck2,
  Filter,
  PencilRuler,
  type LucideIcon,
} from 'lucide-react'
import type { Peptide } from '@/lib/peptides'
import { buildPeptideStory } from '@/lib/peptide-story'

const ICONS: Record<string, LucideIcon> = {
  PencilRuler,
  Cpu,
  Filter,
  FileCheck2,
}

export default function PeptideStory({ peptide }: { peptide: Peptide }) {
  const story = buildPeptideStory(peptide)

  return (
    <div id="production" className="monograph-section bench-panel p-4 sm:p-6">
      <div className="mb-3 flex items-center gap-2.5">
        <h2 className="text-h2">
          How {peptide.name} is made
        </h2>
      </div>

      <p className="mb-6 text-small text-ink-faint">{story.intro}</p>

      <SynthesisPipelineSvg peptide={peptide} />

      <details><summary className="mb-4 cursor-pointer py-3 text-small font-medium">Stage details and references</summary><ol className="relative space-y-5 border-l border-hairline pl-6">
        {story.beats.map((beat, i) => {
          const Icon = ICONS[beat.icon] ?? Cpu
          return (
            <li key={i} className="relative">
              <span className="absolute -left-[2.05rem] flex h-7 w-7 items-center justify-center rounded-md border border-accent/25 bg-surface text-accent">
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <Link
                href={`/synthesis#${beat.stage}`}
                className="group inline-flex min-h-11 items-center gap-1.5 text-small font-semibold tracking-tight text-ink transition-colors hover:text-accent"
              >
                {beat.title}
                <ArrowRight className="h-3 w-3 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
              </Link>
              <p className="mt-1 text-small text-ink-faint">
                {beat.body}
              </p>
            </li>
          )
        })}
      </ol></details>

      <Link
        href="/synthesis"
        className="group mt-6 inline-flex min-h-11 items-center gap-1.5 text-small font-medium text-accent"
      >
        Walk the full synthesis pipeline
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  )
}
