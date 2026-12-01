import Link from 'next/link'
import SynthesisPipelineSvg from './SynthesisPipelineSvg'
import {
  ArrowRight,
  Cpu,
  FileCheck2,
  Filter,
  PencilRuler,
  Sparkles,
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
    <div id="production" className="monograph-section rounded-2xl border border-accent/15 bg-gradient-to-br from-[#7EE0B5]/[0.05] to-transparent p-6 md:p-7">
      <div className="mb-3 flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
          <Sparkles className="h-4 w-4" strokeWidth={1.75} />
        </span>
        <h2 className="text-sm font-semibold tracking-tight">
          How {peptide.name} is made
        </h2>
      </div>

      <p className="mb-6 text-sm leading-relaxed text-ink/65">{story.intro}</p>

      <SynthesisPipelineSvg peptide={peptide} />

      <details><summary className="mb-4 cursor-pointer text-sm font-medium">Stage details and references</summary><ol className="relative space-y-5 border-l border-hairline pl-6">
        {story.beats.map((beat, i) => {
          const Icon = ICONS[beat.icon] ?? Cpu
          return (
            <li key={i} className="relative">
              <span className="absolute -left-[2.05rem] flex h-7 w-7 items-center justify-center rounded-lg border border-accent/25 bg-surface text-accent">
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
              <Link
                href={`/synthesis#${beat.stage}`}
                className="group inline-flex items-center gap-1.5 text-[13px] font-semibold tracking-tight text-ink/85 transition-colors hover:text-accent"
              >
                {beat.title}
                <ArrowRight className="h-3 w-3 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
              </Link>
              <p className="mt-1 text-[13px] leading-relaxed text-ink/60">
                {beat.body}
              </p>
            </li>
          )
        })}
      </ol></details>

      <Link
        href="/synthesis"
        className="group mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-accent"
      >
        Walk the full synthesis pipeline
        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  )
}
