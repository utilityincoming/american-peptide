import { readTrace } from '../../coordinates'
import { entries } from '../../models'

// Build the same validated traces as the atlas. A request cannot trigger
// a lookup for an arbitrary accession or point the browser at an archive.
export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return entries.map(({ pdb }) => ({ pdb }))
}

export async function GET(_request: Request, { params }: { params: Promise<{ pdb: string }> }) {
  const { pdb } = await params
  const entry = entries.find(m => m.pdb === pdb)
  if (!entry) return new Response(null, { status: 404 })
  return Response.json({ pdb, trace: await readTrace(entry) })
}
