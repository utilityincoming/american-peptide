// Editorial starting points for comparing structures, independent of the receptor network.
export const collections = [
  { key: 'incretins', label: 'Incretin analogues', members: ['semaglutide', 'tirzepatide', 'retatrutide', 'liraglutide'] },
  { key: 'amylin', label: 'Amylin analogues', members: ['cagrilintide', 'pramlintide'] },
  { key: 'ghrh', label: 'Growth hormone releasing hormone analogues', members: ['cjc-1295-with-dac', 'cjc-1295-no-dac', 'sermorelin', 'tesamorelin'] },
  { key: 'secretagogues', label: 'Growth hormone secretagogues', members: ['ipamorelin', 'ghrp-2', 'ghrp-6', 'hexarelin'] },
  { key: 'mitochondrial', label: 'Mitochondrial peptides', members: ['mots-c', 'humanin'] },
  { key: 'apelin', label: 'Apelin receptor ligands', members: ['apelin-13', 'elabela'] },
  { key: 'melanocortins', label: 'Melanocortin analogues', members: ['pt-141', 'melanotan-1'] },
  { key: 'reproductive', label: 'Reproductive signaling', members: ['kisspeptin-10', 'gonadorelin'] },
  { key: 'three-residues', label: 'Three-residue structures', members: ['glutathione', 'kpv', 'cartalax', 'ghk-cu'] },
  { key: 'seven-residues', label: 'Seven-residue structures', members: ['semax', 'selank', 'tb-500'] },
  { key: 'two-sulfur', label: 'Two sulfur atoms', members: ['aod-9604', 'humanin', 'mots-c'] },
  { key: '28-residues', label: '28-residue structures', members: ['vip', 'thymosin-alpha-1'] },
  { key: 'below-650', label: 'Below 650 Da', members: ['epitalon', 'ss-31', 'dihexa', 'ghk-cu'] },
  { key: '800-900', label: '800–900 Da', members: ['dsip', 'argireline', 'hexarelin'] },
  { key: '1200-1500', label: '1,200–1,500 Da', members: ['bpc-157', 'ara-290', 'kisspeptin-10'] },
  { key: 'above-4000', label: 'Above 4,000 Da', members: ['ll-37', 'cagrilintide', 'tesamorelin'] },
]

export function relatedMaps(slug: string) {
  const matches = collections.flatMap(({ label, members }) => members.includes(slug)
    ? members.filter(id => id !== slug).map(id => ({ id, label }))
    : [])
  return matches.filter((item, i) => matches.findIndex(other => other.id === item.id) === i)
}
