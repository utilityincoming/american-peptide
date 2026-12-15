import { collection, options } from './collection'
import ExplorerRoute from './ExplorerRoute'

export const metadata = { title: 'Citation explorer', robots: { index: false, follow: false } }

export default async function Page({ searchParams }: { searchParams: Promise<{ compound?: string }> }) {
  const record = collection((await searchParams).compound)
  return <ExplorerRoute record={record} options={options} />
}
