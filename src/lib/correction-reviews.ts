// Keys are original PMIDs. A null notice means PubMed cites the erratum by
// journal reference alone. Only describe changes confirmed in publisher text.
type Review = {
  notice: string | null
  doi?: string
  summary: string
  scope: 'publisher' | 'record'
}

const reviews: Record<string, Review> = {
  '1475566': { notice: null, scope: 'record', summary: 'PubMed cites Sleep 1993, volume 16, page 198. The change could not be verified.' },
  '25104110': { notice: null, doi: '10.1017/erm.2014.16', scope: 'publisher', summary: 'The publisher replaced panels d and g of Figure 4 to correct production errors.' },
  '26284720': { notice: '26746470', scope: 'record', summary: 'JAMA flagged incorrect data in tables and an online figure. The weight changes here match the current PubMed abstract. The individual corrections remain unverified.' },
  '33678061': { notice: '34003064', scope: 'record', summary: 'The indexed notice does not specify what changed in this reanalysis.' },
  '34186022': { notice: '34274062', scope: 'record', summary: 'The indexed notice does not specify what changed in SURPASS-1.' },
  '34305810': { notice: '34858353', scope: 'publisher', summary: 'The authors moved three safety values to their correct columns in the SUSTAIN 6 row of Table 2. Use the corrected table.' },
  '34320351': { notice: '34525370', scope: 'record', summary: 'The indexed notice does not specify what changed in this MOTS-c study.' },
  '37908750': { notice: '38549766', scope: 'publisher', summary: 'The authors corrected an affiliation and the funding statement. They reported no change to the scientific conclusions.' },
  '38856224': { notice: '41880634', scope: 'record', summary: 'The indexed notice does not specify what changed in this liver fibrosis trial.' },
  '40172827': { notice: '40560293', scope: 'publisher', summary: 'The authors restored missing sentences and a reference and clarified that neuroprotective effects were potential.' },
  '40908429': { notice: '41240216', scope: 'publisher', summary: 'The journal replaced Figures 1–3. Consult the corrected figures for telomere measurements in cultured cells.' },
  '40975112': { notice: '41016402', scope: 'record', summary: 'The indexed notice does not specify what changed in this pediatric trial.' },
  '42119587': { notice: '42242249', scope: 'record', summary: 'The indexed notice does not specify what changed in this weight maintenance trial.' },
  '42251859': { notice: '42320507', scope: 'record', summary: 'The indexed notice identifies the CagriSema trial but does not specify what changed.' },
}

export function correctionReview(pmid: string) {
  const review = reviews[pmid]
  if (!review) return
  const href = review.notice ? 'https://pubmed.ncbi.nlm.nih.gov/' + review.notice + '/'
    : review.doi ? 'https://doi.org/' + review.doi : undefined
  return { ...review, href }
}

export const reviewedCorrections = Object.entries(reviews).map(([pmid, review]) => [pmid, review.notice])
