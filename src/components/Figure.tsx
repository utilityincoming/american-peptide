import Image from 'next/image'

const subjects = { vial: 'Research vial', cake: 'Lyophilized cake', coa: 'Redacted batch COA' }
type Photo = { src: string; strength: string }

// Local photographs only. See docs/monograph-photos.md.
export default function Figure({ name, subject, photo }: {
  name: string; subject: keyof typeof subjects; photo?: Photo
}) {
  const label = subjects[subject]
  const alt = photo && subject === 'vial'
    ? `${name} ${photo.strength} research vial, lyophilized powder, batch COA on request`
    : `${name} ${label.toLowerCase()}`
  return <figure data-figure={subject} className="mt-3 min-w-0">
    {photo ? <Image src={photo.src} width={800} height={600} alt={alt} className="aspect-[4/3] w-full rounded-lg object-contain"/>
      : <div role="img" aria-label={alt + ' photograph unavailable'} className="grid aspect-[4/3] place-content-center rounded-lg border border-hairline bg-panel p-2 text-center text-xs text-ink-muted">
          <span>{label}</span><span>Photo pending</span>
        </div>}
  </figure>
}
