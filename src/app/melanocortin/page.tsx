import SourcingCard from '@/components/SourcingCard'
import SourcingHandoff from '@/components/SourcingHandoff'
import MelanocortinPage from './MelanocortinPage'

// Server wrapper: the sourcing card and handoff read the vendor directory (and
// through it the peptide catalog), so they render here and reach the client
// page as slots.
export default function Page() {
  return (
    <MelanocortinPage
      sourcing={<SourcingCard slugs={['pt-141', 'melanotan-1']} accent="var(--hue-green)" />}
      handoff={<SourcingHandoff page="melanocortin" />}
    />
  )
}
