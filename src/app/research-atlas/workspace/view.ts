import { kinds } from './collection'

export const emptyView = { query: '', kind: '', group: '' }
export type View = typeof emptyView

export function readView(raw: string | null): View {
  try {
    const value = JSON.parse(raw ?? 'null')
    return {
      query: typeof value?.query === 'string' ? value.query : '',
      kind: kinds.includes(value?.kind) ? value.kind : '',
      group: typeof value?.group === 'string' ? value.group : '',
    }
  } catch {
    return emptyView
  }
}
