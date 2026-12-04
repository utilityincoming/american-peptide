import type { StructureGlyph } from '@/lib/peptide-visuals'

const paths: Record<StructureGlyph, string> = {
  ring: 'M12 4.2 18.8 8.1v7.8L12 19.8 5.2 15.9V8.1Z',
  chain: 'M3.2 16.8 7.4 7.6l4.2 9.2 4.2-9.2 4.8 9.2',
  ribbon: 'M4 15.2c2.4-6.2 5.2-7.4 7.6-3.2 2 3.4 4.2 4.2 6.6-1.2 1.6-3.6 2.2-6 0-6.6-2.8-1-4.2 2.6-6.2 2.6-2.2 0-3.2-3.6-5.2-1.6-1.6 1.6-1.8 6.4-2.8 10',
  conjugate: 'M3 17.2 6.8 9.2l3.8 7.2 3.6-7.2 4.2 7.2M10.6 9.6 14 5h5.2',
  antibody: 'M12 12.2V20M12 12.2 6.2 5.2M12 12.2 17.8 5.2M6.2 5.2h3.2M17.8 5.2h-3.2',
}

/** Crisp structural-class mark: ring, chain, ribbon, or acylated conjugate. */
export default function StructureMotifIcon({ glyph }: { glyph: StructureGlyph }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0 text-accent" aria-hidden="true" focusable="false">
      <path d={paths[glyph]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}
