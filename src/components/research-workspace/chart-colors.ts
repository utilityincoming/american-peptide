// Theme-aware chart colours: CSS variables from globals.css, so the same
// recharts markup reads correctly on the dark and the light surfaces.
const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']

export function seriesColor(index: number): string {
  return COLORS[index % COLORS.length]
}

/** Gridlines. */
export const CHART_GRID = 'var(--chart-grid)'
/** Axis lines and tick labels (recharts fills tick text with the axis stroke). */
export const CHART_AXIS = 'var(--ink-subtle)'
/** Tooltip panel, matching raised surfaces in either theme. */
export const CHART_TOOLTIP = {
  background: 'var(--surface-elevated)',
  border: '1px solid var(--hairline-strong)',
  borderRadius: 8,
  color: 'var(--ink)',
  fontSize: 12,
}
