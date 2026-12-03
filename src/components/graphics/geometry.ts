export const snapTick = (coordinate: number) => Math.floor(coordinate) + 0.5

export function sequenceRows<T>(items: readonly T[], columns = 16): T[][] {
  if (!Number.isInteger(columns) || columns < 1) throw new RangeError('Expected positive column count')
  return Array.from({ length: Math.ceil(items.length / columns) }, (_, i) =>
    items.slice(i * columns, (i + 1) * columns))
}
