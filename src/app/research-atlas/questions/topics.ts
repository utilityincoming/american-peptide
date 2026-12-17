import { introductions, readings } from '@/app/catalog/[slug]/AtlanticHero'
import { mapEntry } from '@/lib/map-entries'
import { networkHref, networkId, networkStudies } from '@/lib/network-studies'

function paper(slug: string, receptor: string, mechanism: string) {
  const pmid = introductions.get(slug)?.pmid
  const study = pmid && readings.get(pmid)
  if (!pmid || !study) throw new Error('Missing featured paper for ' + slug)
  // Further verified records for the same compound, beyond the single featured paper.
  const network = networkStudies.filter(record => record.compounds.includes(slug) && record.pmid !== pmid)
    .map(record => ({ name: record.name, kind: record.kind, href: networkHref(networkId(record)) }))
  return { entry: mapEntry(slug), receptor, mechanism, pmid, study, network }
}

export const topics = [
  {
    key: 'tumor-progression',
    label: 'Tumor progression',
    question: 'How did the trials define progression?',
    context: 'PROMID measured time to tumor progression. CLARINET counted progression or death. The trials enrolled different populations, so their results cannot rank the two compounds.',
    pair: [
      paper('octreotide', 'Somatostatin receptors', 'Octreotide mimics somatostatin. Activating these receptors can reduce hormone release. PROMID studied how long it took for midgut tumors to progress.'),
      paper('lanreotide', 'Somatostatin receptors', 'Lanreotide also mimics somatostatin. CLARINET studied nonfunctioning neuroendocrine tumors and tracked tumor progression and survival.'),
    ],
  },
  {
    key: 'hormone-suppression',
    label: 'Hormone suppression',
    question: 'What does hormone suppression tell us?',
    context: 'One trial measured estradiol in adults. A review examined pubertal suppression in children. These outcomes answer different questions about reproductive hormones.',
    pair: [
      paper('triptorelin', 'GnRH receptors', 'Sustained stimulation of pituitary GnRH receptors reduces the signals that drive ovarian estradiol production. The trial tracked this effect through blood tests.'),
      paper('histrelin', 'GnRH receptors', 'Sustained exposure to histrelin reduces the pituitary response to GnRH. Researchers studied how this affects the timing of puberty.'),
    ],
  },
  {
    key: 'blood-pressure',
    label: 'Blood pressure',
    question: 'Does a pressure response predict survival?',
    context: 'ATHOS-3 assessed blood pressure at three hours. VASST measured mortality at 28 days in a different population. Together these studies cannot tell us whether an early response predicts survival.',
    pair: [
      paper('angiotensin-ii', 'Angiotensin receptors', 'Angiotensin II can narrow blood vessels through AT1 receptors. This can raise blood pressure, the response assessed in ATHOS-3.'),
      paper('vasopressin', 'Vasopressin receptors', 'Vasopressin acts on V1a receptors in blood vessels to increase vascular tone. VASST assessed survival in people with septic shock.'),
    ],
  },
]
