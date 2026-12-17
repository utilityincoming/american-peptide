import { getImageProps } from 'next/image'
import LocalImage from './LocalImage'

const subjects = { vial: 'Research vial', cake: 'Lyophilized cake', coa: 'Redacted batch COA' }
type Photo = { src: string; strength: string }

// Local photographs only. See docs/monograph-photos.md.
export default function Figure({ name, subject, photo }: {
  name: string; subject: keyof typeof subjects; photo?: Photo
}) {
  const label = subjects[subject]
  const illustration = `${label} illustration`
  const alt = photo && subject === 'vial'
    ? `${name} ${photo.strength} research vial, lyophilized powder, batch COA on request`
    : `${name} ${label.toLowerCase()}`
  return <figure data-figure={subject} className="mt-3 min-w-0">
    {photo ? <LocalImage {...getImageProps({ src: photo.src, width: 800, height: 600, alt }).props} width={800} height={600} alt={alt} className="aspect-[4/3] w-full rounded-md object-contain"/>
      : <>
          <svg role="img" aria-label={illustration} viewBox="0 0 160 120" width="160" height="120" className="h-auto w-full rounded-md border border-hairline bg-panel"
            stroke="var(--gfx-muted)" strokeWidth="2" fill="none">
            <title>{illustration}</title>
            <desc>{subject === 'coa' ? 'Document outline with a schematic trace.' : 'Sealed glass vial with a layer of dried material at its base.'}</desc>
            {subject === 'coa' ? <>
              <path d="M47 14h49l17 17v75H47zM96 14v17h17M56 38h25M56 47h46M56 90h46"/>
              <path stroke="var(--gfx-accent)" d="M56 78h12l4-9 4 9h8l5-22 4 22h9"/>
            </> : <>
              <rect x="59" y="13" width="42" height="15" rx="3" fill="var(--gfx-muted)" fillOpacity=".25"/>
              <path d="M65 28v9q0 4-9 10t-5 14v34q0 10 10 10h38q10 0 10-10V61q4-8-5-14t-9-10v-9Z"/>
              <path d="M55 84q12-3 25 0t25 0v10q0 7-7 7H62q-7 0-7-7Z" fill="var(--gfx-muted)" fillOpacity=".35"/>
              <path d="M60 57v21M70 33h20"/>
            </>}
          </svg>
          <figcaption className="mt-1 text-small text-ink-muted">{label} · Illustration only</figcaption>
        </>}
  </figure>
}
