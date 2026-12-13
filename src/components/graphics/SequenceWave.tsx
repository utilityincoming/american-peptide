// Decorative halftone, never a structure or a plot. Repeat short motifs to keep the wave wide.
// The sequence sets the phase and highlights so equal lengths still vary.
export function SequenceWave({ sequence, width, className }: {
  sequence?: string
  width?: number
  className?: string
}) {
  const columns = sequence ? Math.max(30, sequence.length) : 35
  const phase = Array.from(sequence ?? '').reduce((sum, code, i) => sum + code.charCodeAt(0) * (i + 1), 0) % 360
  // Group round strokes by diameter to avoid hundreds of DOM nodes per hero.
  const dots = new Map<number, string>()
  for (let i = 0; i < columns; i++) {
    const crest = 4 + 2.6 * Math.sin(i * 7 / columns + phase * Math.PI / 180)
    const highlight = (sequence ? sequence.charCodeAt(i % sequence.length) : i) % 5 === 0
    for (let row = 0; row < 9; row++) {
      const distance = Math.abs(row - crest)
      const diameter = highlight && distance < 0.6 ? 9 : Math.round(1.5 + 6.5 * Math.exp(-distance * distance / 3))
      dots.set(diameter, (dots.get(diameter) ?? '') + `M${5 + i * 10} ${5 + row * 10}h.01`)
    }
  }

  return (
    <svg aria-hidden="true" className={className} width={width} height={width && width * 9 / columns}
      viewBox={`0 0 ${columns * 10} 90`} xmlns="http://www.w3.org/2000/svg">
      {Array.from(dots, ([diameter, path]) => (
        <path key={diameter} d={path} fill="none" strokeLinecap="round" strokeWidth={diameter}
          stroke={diameter === 9 ? '#7DD3FC' : '#7EE0B5'} />
      ))}
    </svg>
  )
}
