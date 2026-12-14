// Editorial starting points for comparing structures, independent of the receptor network.
const groups = [
  ['Incretin analogues', 'semaglutide', 'tirzepatide', 'retatrutide', 'liraglutide'],
  ['Amylin analogues', 'cagrilintide', 'pramlintide'],
  ['Growth hormone releasing hormone analogues', 'cjc-1295-with-dac', 'cjc-1295-no-dac', 'sermorelin', 'tesamorelin'],
  ['Growth hormone secretagogues', 'ipamorelin', 'ghrp-2', 'ghrp-6', 'hexarelin'],
  ['Mitochondrial peptides', 'mots-c', 'humanin'],
  ['Apelin receptor ligands', 'apelin-13', 'elabela'],
  ['Melanocortin analogues', 'pt-141', 'melanotan-1'],
  ['Reproductive signaling', 'kisspeptin-10', 'gonadorelin'],
  ['Three-residue structures', 'glutathione', 'kpv', 'cartalax', 'ghk-cu'],
  ['Seven-residue structures', 'semax', 'selank', 'tb-500'],
  ['Two sulfur atoms', 'aod-9604', 'humanin', 'mots-c'],
  ['28-residue structures', 'vip', 'thymosin-alpha-1'],
  ['Below 650 Da', 'epitalon', 'ss-31', 'dihexa', 'ghk-cu'],
  ['800–900 Da', 'dsip', 'argireline', 'hexarelin'],
  ['1,200–1,500 Da', 'bpc-157', 'ara-290', 'kisspeptin-10'],
  ['Above 4,000 Da', 'll-37', 'cagrilintide', 'tesamorelin'],
]

export function relatedMaps(slug: string) {
  return groups.flatMap(([label, ...members]) => members.includes(slug)
    ? members.filter(id => id !== slug).map(id => ({ id, label }))
    : [])
}
