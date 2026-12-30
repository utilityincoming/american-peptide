import Link from 'next/link'
import { browsePath, path, timelinePath } from '../structures/models'
import { workspace } from './collection'

const links = {
  browse: [browsePath, 'Browse 3D structures'],
  compare: [path, 'Compare structures'],
  timeline: [timelinePath, 'Structural evidence timeline'],
  workspace: [workspace, 'Research workspace'],
  agent: ['/research', 'Peptide Agent'],
}

export default function ResearchNav({ current }: { current: keyof typeof links }) {
  return (
    <nav aria-label="Find research" className="my-3 flex flex-wrap gap-x-5 text-sm font-medium text-accent">
      {Object.entries(links).map(([key, [href, title]]) => current !== key && (
        <Link key={key} className="inline-flex min-h-11 items-center hover:underline" href={href} prefetch={false}>
          {title} →
        </Link>
      ))}
    </nav>
  )
}
