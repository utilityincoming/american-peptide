import { ImageResponse } from 'next/og'
import { loadOgFonts, OG_SIZE } from '@/lib/og'

export async function researchShareCard(title: string, description: string, count: string) {
  const mint = '#86e6c2'
  const blue = '#76b7db'
  return new ImageResponse(
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', ...OG_SIZE,
      background: '#0b2135', color: '#fffcf4', padding: '64px 74px', fontFamily: 'Space Grotesk' }}>
      <div style={{ display: 'flex', alignItems: 'center', fontSize: 36, fontWeight: 700 }}>
        <svg width="64" height="52" viewBox="0 0 64 52">
          <path d="M6 39L25 13L44 39" stroke={mint} strokeWidth="5" fill="none" />
          <circle cx="6" cy="39" r="6" fill="#fa8d7e" />
          <circle cx="25" cy="13" r="6" fill={mint} />
          <circle cx="44" cy="39" r="6" fill="#fa8d7e" />
        </svg>
        AmericanPeptide
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', width: 645 }}>
        <span style={{ color: mint, fontSize: 24, letterSpacing: 4 }}>{count}</span>
        <span style={{ fontWeight: 700, fontSize: 80, lineHeight: 1.1, margin: '16px 0 22px' }}>{title}</span>
        <span style={{ color: '#c4dced', fontSize: 32, lineHeight: 1.35 }}>{description}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #37536b', paddingTop: 22, fontSize: 24 }}>
        <span>AmericanPeptide.com</span><span>Research use only</span>
      </div>
      <div style={{ position: 'absolute', display: 'flex', right: 48, top: 74 }}>
        <svg width="450" height="450" viewBox="0 0 450 450" fill="none">
          {[90, 160, 208].map(r => <circle key={r} cx="225" cy="225" r={r} stroke="#32526a" strokeWidth="2" />)}
          <path d="M225 65V225L45 329M225 225L364 305M225 225L303 33M225 225L78 162" stroke={blue} strokeWidth="3" />
          <path d="M225 225L364 305" stroke={mint} strokeWidth="5" />
          {[[225,65,22],[45,329,18],[303,33,13],[78,162,18],[364,305,35],[225,225,46]].map(([x,y,r]) =>
            <circle key={y} cx={x} cy={y} r={r} fill="#14364e" stroke={r > 30 ? mint : blue} strokeWidth="4" />)}
          <circle cx="225" cy="225" r="19" fill={mint} />
          <circle cx="364" cy="305" r="13" fill="#fa8d7e" />
        </svg>
      </div>
    </div>,
    { ...OG_SIZE, fonts: await loadOgFonts() },
  )
}
