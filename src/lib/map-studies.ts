export const studyLabels = {
  human: 'Human',
  animal: 'Animal',
  lab: 'Laboratory',
  review: 'Review',
}

export type StudyKind = keyof typeof studyLabels

// Classify the featured PMID, so a replacement paper never inherits a compound's label.
const studies = new Map<string, StudyKind[]>([
  ['22072637', ['animal']], // adipotide
  ['43165142', ['animal']], // caerulein
  ['37035833', ['animal']], // ghk
  ['25890780', ['animal']], // gonadorelin
  ['1207728', ['lab']], // leu-enkephalin
  ['1901393', ['review']], // met-enkephalin
  ['14507421', ['review']], // somatostatin
  ['1300740', ['animal']], // thymogen
  ['39518916', ['lab']], // vesugen
  ['12420071', ['animal', 'lab']], // vilon
  ['42134073', ['lab']], // angiotensin-i
  ['41178473', ['review']], // bradykinin
  ['21240358', ['animal', 'lab']], // bronchogen
  ['2109679', ['review']], // buserelin
  ['25376170', ['animal']], // dermorphin
  ['25674052', ['animal']], // dihexa
  ['41953732', ['animal']], // neurokinin-b
  ['42976971', ['review']], // neurotensin
  ['34665524', ['lab']], // sermorelin
  ['42932923', ['review']], // substance-p
  ['31599840', ['human']], // pt-141
  ['36404242', ['human']], // leuprolide
  ['42438996', ['human']], // gastrin-17
  ['20053189', ['review']], // abarelix
  ['35489649', ['review']], // angiotensin-iii
  ['39857655', ['animal', 'lab']], // angiotensin-iv
  ['42776684', ['lab']], // anserine
  ['40077698', ['review']], // balenine
  ['42887002', ['review']], // secretin-16129665
  ['42779250', ['animal', 'lab']], // neurokinin-a
  ['41142490', ['human']], // ganirelix
  ['34874343', ['human']], // sincalide
  ['16352683', ['human']], // cjc-1295-with-dac
  ['36056913', ['human']], // thymosin-alpha-1
  ['1531576', ['review']], // nafarelin
  ['37716542', ['review']], // apelin-13
  ['37460365', ['review']], // oxytocin
  ['37478579', ['animal']], // melanotan-2
  ['15645295', ['animal', 'lab']], // ghrp-2
  ['11245256', ['lab']], // kassinin
  ['32674280', ['human']], // ara-290
  ['23417317', ['human']], // argireline
  ['25230094', ['human']], // melanotan-1
  ['35947347', ['human']], // triptorelin
  ['25785049', ['human']], // ghrelin
  ['36044317', ['human']], // vip
  ['32686917', ['animal']], // elabela
  ['39614598', ['animal']], // glucagon
  ['26683629', ['review']], // histrelin
  ['40728007', ['review']], // desmopressin
  ['28910237', ['human']], // exenatide
  ['19704057', ['human']], // octreotide
  ['25014687', ['human']], // lanreotide
  ['11346808', ['human']], // teriparatide
  ['33657294', ['human']], // terlipressin
  ['29949473', ['human']], // carbetocin
  ['25738668', ['human']], // goserelin
  ['18305265', ['human']], // vasopressin
  ['28528561', ['human']], // angiotensin-ii
  ['30919775', ['review']], // amylin
  ['14554208', ['animal']], // bpc-157
  ['34798060', ['human']], // cagrilintide
  ['43108190', ['animal']], // carnosine
  ['265572', ['animal']], // dsip
  ['41207310', ['human']], // eloralintide
  ['40908429', ['lab']], // epitalon
  ['37062921', ['lab']], // ghk-cu
  ['41327290', ['animal']], // ghrp-6
  ['37404670', ['human']], // glutathione
  ['37710348', ['animal', 'lab']], // hexarelin
  ['37917869', ['human']], // humanin
  ['9849822', ['animal']], // ipamorelin
  ['41301510', ['animal']], // kisspeptin-10
  ['18061177', ['animal', 'lab']], // kpv
  ['26284720', ['human']], // liraglutide
  ['26556394', ['review']], // ll-37
  ['40421736', ['human']], // mazdutide
  ['25738459', ['animal']], // mots-c
  ['41217931', ['lab']], // petrelintide
  ['22567179', ['animal']], // pinealon
  ['38493922', ['animal']], // pramlintide
  ['43001755', ['human']], // retatrutide
  ['26356395', ['human']], // selank
  ['33567185', ['human']], // semaglutide
  ['29798983', ['human']], // semax
  ['38602181', ['human']], // ss-31
  ['38330987', ['human']], // survodutide
  ['38382158', ['lab']], // tb-500
  ['25038357', ['human']], // tesamorelin
  ['35658024', ['human']], // tirzepatide
])

export function studyKinds(pmid?: string): StudyKind[] {
  return pmid ? studies.get(pmid) ?? [] : []
}

export function studyLabel(kinds: StudyKind[]) {
  return kinds.map(kind => studyLabels[kind]).join(' + ')
}

export function studyDesign(pmid: string, design: string) {
  const label = studyLabel(studyKinds(pmid))
  if (!label || design === 'Literature review' || design === label + ' study') return design
  if (design === 'Lab study' && label === 'Laboratory') return 'Laboratory study'
  return label + ' · ' + design
}
