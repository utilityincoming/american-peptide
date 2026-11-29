const COLORS = ['#7EE0B5', '#7DD3FC', '#C4B5FD', '#F9A8D4']

export function seriesColor(index: number): string {
  return COLORS[index % COLORS.length]
}
