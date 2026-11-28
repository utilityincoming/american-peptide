import { NextRequest } from 'next/server'
import { publicLookup } from '@/lib/public-lookup'

interface PubChemProp {
  urn: { label: string; name?: string }
  value: { sval?: string; fval?: number; ival?: number }
}

interface PubChemCompound {
  id: { id: { cid: number } }
  props?: PubChemProp[]
}

interface PubChemResponse {
  PC_Compounds?: PubChemCompound[]
  Fault?: { Code: string; Message: string }
}

export interface CompoundResult {
  cid: number
  name: string
  molecularFormula: string | null
  molecularWeight: string | null
}

function findProp(props: PubChemProp[] | undefined, label: string, name?: string) {
  if (!props) return null
  const match = props.find(
    (p) => p.urn.label === label && (name === undefined || p.urn.name === name),
  )
  if (!match) return null
  return match.value.sval ?? match.value.fval?.toString() ?? match.value.ival?.toString() ?? null
}

export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get('name')?.trim()

  if (!name || name.length > 200) {
    return Response.json({ error: 'name must contain 1–200 characters' }, { status: 400 })
  }

  const url = new URL(`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(name)}/JSON`)
  return publicLookup(url, 86_400, (data: PubChemResponse) => {
    if (data.Fault) return null
    const compounds: CompoundResult[] = (data.PC_Compounds ?? []).slice(0, 12).map((c) => ({
      cid: c.id.id.cid,
      name: findProp(c.props, 'IUPAC Name', 'Preferred') ?? findProp(c.props, 'IUPAC Name') ?? name,
      molecularFormula: findProp(c.props, 'Molecular Formula'),
      molecularWeight: findProp(c.props, 'Molecular Weight'),
    }))
    return { compounds }
  }, { compounds: [] })
}
