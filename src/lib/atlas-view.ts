export const lenses = ['Receptors', 'Mechanisms', 'Research areas'] as const
export type Lens = typeof lenses[number]
export const initial = { Receptors: 'GLP-1R', Mechanisms: 'GHRH receptor activation', 'Research areas': 'Weight Loss & Metabolic Health' }
const keys = { Receptors: 'target', Mechanisms: 'mechanism', 'Research areas': 'area' }

export function atlasHref(lens: Lens, topic: string, compound?: string) {
  const query = new URLSearchParams({ [keys[lens]]: topic })
  if (compound) query.set('compound', compound)
  return '/research-atlas?' + query
}

export function resolveAtlas<T extends Record<Lens, string[]> & { slug: string }>(entries: T[], search: string) {
  const params = new URLSearchParams(search)
  const selected = entries.find(entry => entry.slug === params.get('compound'))
  const requested = lenses.find(lens => params.get(keys[lens]))
  const lens = requested ?? (selected && !selected.Receptors.length ? 'Mechanisms' : 'Receptors')
  const topics = Array.from(new Set(entries.flatMap(entry => entry[lens]))).sort()
  const value = params.get(keys[lens])
  const topic = value && topics.includes(value) ? value : selected?.[lens][0] ?? initial[lens]
  const matches = entries.filter(entry => entry[lens].includes(topic))
  const active = matches.find(entry => entry === selected)
    ?? (requested ? undefined : matches.find(entry => entry.slug === 'tirzepatide')) ?? matches[0]
  return { lens, topic, topics, matches, active }
}
