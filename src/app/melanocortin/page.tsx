import SourcingCard from '@/components/SourcingCard'
import MelanocortinPage from './MelanocortinPage'

// Server wrapper: the sourcing card reads the vendor directory (and through it
// the peptide catalog), so it renders here and reaches the client page as a slot.
export default function Page() {
  return <MelanocortinPage sourcing={<SourcingCard slugs={['pt-141', 'melanotan-1']} accent="var(--hue-green)" />} />
}
