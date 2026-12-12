export default function SharedSvgDefs() {
  return (
    <svg viewBox="0 0 8 8" aria-hidden="true" focusable="false" width="0" height="0" className="pointer-events-none absolute">
      <defs>
        <pattern id="gfx-vendor-hatch" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M-1 1l2-2M0 4l4-4m-1 5 2-2" stroke="var(--gfx-ink)" strokeWidth="1.5" />
        </pattern>
        <pattern id="gfx-over-delivery" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="var(--panel)" />
          <path d="M-1 1l2-2M0 6l6-6M5 7l2-2" stroke="var(--measurement-caution)" strokeWidth="2" />
        </pattern>
        <marker id="gfx-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0 0 L6 3 L0 6 Z" fill="var(--gfx-muted)" />
        </marker>
      </defs>
    </svg>
  )
}
