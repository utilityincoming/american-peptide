import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { AtlanticMolecule } from '@/components/AtlanticMolecule'
import type { mapEntry } from './map-entries'

export const OG_SIZE = { width: 1200, height: 630 }
export const OG_CONTENT_TYPE = 'image/png'

async function fonts() {
  const [spectral, labels, greek] = await Promise.all([
    readFile(new URL('./fonts/Spectral-Medium.ttf', import.meta.url)),
    readFile(new URL('./fonts/SpaceGrotesk-400.woff', import.meta.url)),
    readFile(new URL('./fonts/GreekLabels.woff', import.meta.url)),
  ])
  return [
    { name: 'Spectral', data: spectral, weight: 500 as const, style: 'normal' as const },
    { name: 'Space Grotesk', data: labels, weight: 400 as const, style: 'normal' as const },
    { name: 'Greek Labels', data: greek, weight: 400 as const, style: 'normal' as const },
  ]
}

let pending: ReturnType<typeof fonts> | undefined
export function loadOgFonts() {
  return pending ??= fonts()
}

function artwork(name: string) {
  const data = readFileSync(`${process.cwd()}/public/${name}.svg`, 'base64')
  return 'url(data:image/svg+xml;base64,' + data + ')'
}

const contours = artwork('atlantic-contours')
const wordmark = artwork('american-peptide')
const navy = '#0a1a2b'
const tide = '#86e3cf'
const serif = '"Spectral", "Greek Labels", "Space Grotesk"'

type Card = {
  eyebrow: string
  title: string
  subtitle?: string
  footer?: string
  entry?: ReturnType<typeof mapEntry>
}

export function ogImage({ eyebrow, title, subtitle, entry, footer = 'Research use only' }: Card) {
  const width = entry ? 565 : 1010
  const size = Math.min(92, Math.max(42, Math.floor(width / (0.51 * title.length))))
  return (
    <div style={{ ...OG_SIZE, position: 'relative', display: 'flex', flexDirection: 'column',
      padding: '62px 72px', backgroundColor: navy, color: '#fffdf7', fontFamily: 'Space Grotesk' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, ...OG_SIZE, opacity: 0.64,
        backgroundImage: contours, backgroundSize: '1200px 630px', backgroundRepeat: 'no-repeat' }} />
      <div style={{ position: 'absolute', top: 0, left: 0, ...OG_SIZE,
        backgroundImage: 'linear-gradient(90deg, #0a1a2b 0%, rgba(10,26,43,0.9) 42%, rgba(10,26,43,0.05) 100%)' }} />
      <div style={{ width: 430, height: 71, backgroundImage: wordmark,
        backgroundSize: 'contain', backgroundRepeat: 'no-repeat' }} />
      <div style={{ display: 'flex', flexGrow: 1, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', width }}>
          <div style={{ display: 'flex', alignItems: 'center', textTransform: 'uppercase',
            fontSize: 21, letterSpacing: 3, color: tide, marginBottom: 15 }}>
            <div style={{ width: 48, height: 3, marginRight: 16, backgroundColor: '#ff9b83' }} />
            {eyebrow}
          </div>
          <div style={{ display: 'flex', fontFamily: serif, fontSize: size, fontWeight: 500,
            lineHeight: 1.08, letterSpacing: -size * 0.045, wordBreak: 'break-word' }}>{title}</div>
          {subtitle && <div style={{ display: 'flex', fontFamily: serif, fontWeight: 500, color: tide,
            fontSize: subtitle.length < 22 ? 90 : 39, lineHeight: 1.12, letterSpacing: subtitle.length < 22 ? -4 : -1 }}>
            {subtitle}
          </div>}
        </div>
        {entry && <AtlanticMolecule entry={entry} share />}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 21,
        borderTop: '2px solid #354a5b', fontSize: 23, color: '#dce6f0' }}>
        <span>americanpeptide.com</span><span>{footer}</span>
      </div>
    </div>
  )
}
