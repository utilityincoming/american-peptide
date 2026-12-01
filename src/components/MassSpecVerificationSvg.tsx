import type { massSpectrum } from '@/lib/biophysics/mass'

type Spectrum = NonNullable<ReturnType<typeof massSpectrum>>

export default function MassSpecVerificationSvg({ model, ion, deletions, observedX }: {
  model: Spectrum
  ion: Spectrum['ions'][number]
  deletions: boolean
  observedX: number | null
}) {
  return (
    <svg
      viewBox="0 0 520 105"
      role="img"
      aria-label="Theoretical positive ESI stick spectrum"
      className="w-full max-w-2xl"
    >
      <title>Theoretical ion positions</title>
      <desc>
        Horizontal position represents m/z. Tall sticks are intact ions. Short sticks are
        single-deletion candidates for the selected charge. Heights are schematic.
      </desc>
      <path d="M10 83H502" stroke="var(--ink-muted)" />
      {deletions &&
        ion.deletions.map((d) => {
          const x = 12 + (480 * d.mz) / model.ions[0].mz
          return <path key={d.code} d={`M${x} 82v-18`} stroke="var(--ink-muted)" />
        })}
      {model.ions.map((i) => {
        const x = 12 + (480 * i.mz) / model.ions[0].mz
        return (
          <g key={i.z}>
            <path
              d={`M${x} 82V26`}
              stroke={ion.z === i.z ? 'var(--accent)' : 'var(--ink)'}
              strokeWidth={ion.z === i.z ? 4 : 2}
            />
            <text x={x} y="20" fill="var(--ink)" textAnchor="middle" fontSize="12">
              {i.z}+
            </text>
          </g>
        )
      })}
      {observedX !== null && (
        <g stroke="var(--residue-special)">
          <path d={`M${observedX} 30v53`} strokeWidth="2" strokeDasharray="3 3" />
          <path d={`M${observedX - 4} 29l4-5 4 5-4 5z`} fill="var(--residue-special)" />
        </g>
      )}
      <text x="12" y="100" fill="var(--ink-muted)" fontSize="11">
        0
      </text>
      <text x="502" y="100" textAnchor="end" fill="var(--ink-muted)" fontSize="11">
        {model.ions[0].mz.toFixed(2)} m/z
      </text>
    </svg>
  )
}
