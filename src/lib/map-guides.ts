// Editorial starting points for comparing structures, independent of the receptor network.
export const collections = [
  { key: 'incretins', label: 'Incretin analogues', members: ['semaglutide', 'tirzepatide', 'retatrutide', 'liraglutide', 'survodutide', 'exenatide', 'mazdutide'] },
  { key: 'amylin', label: 'Amylin and analogues', members: ['cagrilintide', 'pramlintide', 'amylin', 'eloralintide', 'petrelintide'] },
  { key: 'vasopressin', label: 'Vasopressin and analogues', members: ['vasopressin', 'desmopressin', 'terlipressin'] },
  { key: 'somatostatin', label: 'Somatostatin and analogues', members: ['somatostatin', 'octreotide', 'lanreotide'] },
  { key: 'gnrh', label: 'GnRH agonists', members: ['gonadorelin', 'goserelin', 'nafarelin', 'histrelin', 'leuprolide', 'triptorelin', 'buserelin'] },
  { key: 'angiotensins', label: 'Angiotensins', members: ['angiotensin-i', 'angiotensin-ii', 'angiotensin-iii', 'angiotensin-iv', 'angiotensin-1-7'] },
  { key: 'gnrh-antagonists', label: 'GnRH antagonists', members: ['cetrorelix', 'ganirelix', 'degarelix', 'abarelix'] },
  { key: 'digestive', label: 'Digestive hormones', members: ['secretin-16129665', 'gastrin-17', 'caerulein', 'sincalide'] },
  { key: 'neuropeptides', label: 'Neuropeptides', members: ['neurotensin', 'neurokinin-a', 'neurokinin-b', 'kassinin'] },
  { key: 'histidine', label: 'Histidine dipeptides', members: ['carnosine', 'anserine', 'homocarnosine', 'balenine'] },
  { key: 'oxytocin', label: 'Oxytocin and carbetocin', members: ['oxytocin', 'carbetocin'] },
  { key: 'enkephalins', label: 'Enkephalins', members: ['leu-enkephalin', 'met-enkephalin'] },
  { key: 'sensory', label: 'Sensory signaling', members: ['bradykinin', 'substance-p'] },
  { key: 'vascular', label: 'Vasoactive hormones', members: ['angiotensin-ii', 'vasopressin'] },
  { key: 'glucagon', label: 'Glucagon receptor signaling', members: ['glucagon', 'mazdutide', 'survodutide', 'retatrutide'] },
  { key: 'ghrh', label: 'Growth hormone releasing hormone analogues', members: ['cjc-1295-with-dac', 'cjc-1295-no-dac', 'sermorelin', 'tesamorelin'] },
  { key: 'secretagogues', label: 'Growth hormone secretagogues', members: ['ipamorelin', 'ghrp-2', 'ghrp-6', 'hexarelin'] },
  { key: 'mitochondrial', label: 'Mitochondrial peptides', members: ['mots-c', 'humanin'] },
  { key: 'apelin', label: 'Apelin receptor ligands', members: ['apelin-13', 'elabela'] },
  { key: 'melanocortins', label: 'Melanocortin analogues', members: ['pt-141', 'melanotan-1', 'melanotan-2'] },
  { key: 'reproductive', label: 'Reproductive signaling', members: ['kisspeptin-10', 'gonadorelin', 'triptorelin', 'leuprolide'] },
  { key: 'three-residues', label: 'Three-residue structures', members: ['glutathione', 'kpv', 'cartalax', 'pinealon', 'vesugen', 'ghk-cu', 'ghk'] },
  { key: 'seven-residues', label: 'Seven-residue structures', members: ['semax', 'selank', 'tb-500'] },
  { key: 'two-sulfur', label: 'Two sulfur atoms', members: ['aod-9604', 'humanin', 'mots-c'] },
  { key: '28-residues', label: '28-residue structures', members: ['vip', 'thymosin-alpha-1', 'ghrelin'] },
  { key: 'below-650', label: 'Below 650 Da', members: ['epitalon', 'ss-31', 'dihexa', 'ghk-cu', 'ghk'] },
  { key: '800-900', label: '800–900 Da', members: ['dsip', 'argireline', 'hexarelin', 'dermorphin'] },
  { key: '1200-1500', label: '1,200–1,500 Da', members: ['bpc-157', 'ara-290', 'kisspeptin-10', 'leuprolide'] },
  { key: 'above-4000', label: 'Above 4,000 Da', members: ['ll-37', 'cagrilintide', 'tesamorelin', 'acth', 'teriparatide', 'petrelintide', 'exenatide', 'mazdutide'] },
  { key: 'dipeptides', label: 'Dipeptides', members: ['vilon', 'thymogen'] },
  { key: 'tetrapeptides', label: 'Four-residue structures', members: ['epitalon', 'bronchogen', 'prostamax', 'ss-31'] },
  { key: 'nonapeptides', label: 'Cyclic nonapeptides', members: ['oxytocin', 'vasopressin'] },
  { key: 'acetylated', label: 'Acetylated cosmetic peptides', members: ['argireline', 'snap-8'] },
  { key: 'disulfide', label: 'Disulfide-containing peptides', members: ['somatostatin', 'adipotide', 'oxytocin', 'vasopressin'] },
]

export function collectionMatches(names: Record<string, string>, query: string) {
  const normalize = (s: string) => s.toLowerCase().replace(/[\s,‐‑–—-]+/g, '')
  const term = normalize(query)
  return collections.filter(({ key, label, members }) =>
    [key, label, ...members, ...members.map(id => names[id])].some(value => normalize(value).includes(term)),
  )
}

export function relatedMaps(slug: string) {
  const shared = new Map<string, string[]>()
  for (const { label, members } of collections) {
    if (!members.includes(slug)) continue
    for (const id of members) {
      if (id !== slug) shared.set(id, [...(shared.get(id) ?? []), label])
    }
  }
  // Prefer multiple shared features, preserving editorial order for ties.
  return [...shared].sort((a, b) => b[1].length - a[1].length)
    .map(([id, labels]) => ({ id, label: labels.join(' · ') }))
}
