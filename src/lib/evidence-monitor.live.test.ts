import { expect, it } from 'vitest'
import { citationInventory } from './citation-inventory'
import { scan } from './evidence-monitor'

// Public workflow logs contain coverage only. No Redis access or editorial findings.
it.runIf(process.env.PUBMED_COVERAGE === '1')('checks live PubMed coverage', async () => {
  const result = await scan(citationInventory(), null)
  console.log('PubMed IDs assessed:', result.checked, 'of', result.total)
  const missing = result.findings.filter(row => row.flags.includes('Missing')).length
  console.log('Records returned:', result.checked - missing, 'repeated omissions:', missing)
  expect(result.checked).toBe(result.total)
  expect(result.failed.length).toBe(0)
}, 285000)
