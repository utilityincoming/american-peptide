// Keep a compound's accent stable in search results, monographs and comparisons.
const signature: Readonly<Record<string, string>> = {
  semaglutide: '#08615E',
  tirzepatide: '#284E80',
  retatrutide: '#88384D',
  'ghk-cu': '#205981',
  'igf-1-lr3': '#305875',
  'nad-plus': '#695080',
  'slu-pp-332': '#835029',
}
const palette = ['#305875', '#695080', '#835029', '#31634D', '#843C55', '#384981', '#14636A', '#664C40']

export function vialColor(slug: string): string {
  if (Object.hasOwn(signature, slug)) return signature[slug]
  let hash = 0
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return palette[hash % palette.length]
}
