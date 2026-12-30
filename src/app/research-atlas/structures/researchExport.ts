import type { Entry, Trace } from './models'
import { papers, records } from './timeline/records'

export type ExportModel = Entry & { name: string; trace: Trace | null }

// Volume, pages or article number, and author order from each PDB record's
// primary citation. Follow PubMed for name spelling (e.g. PMID 34561620).
const bibliography: Record<Entry['pmid'], { volume: string; pages: string; authors: string[] }> = {
  '1549776': {
    volume: '255', pages: '306-312',
    authors: [
      'de Vos, A. M.', 'Ultsch, M.', 'Kossiakoff, A. A.',
    ],
  },
  '8943276': {
    volume: '271', pages: '32197-32203',
    authors: [
      'Sundström, M.', 'Lundqvist, T.', 'Rödin, J.', 'Giebel, L. B.', 'Milligan, D.',
      'Norstedt, G.',
    ],
  },
  '34260945': {
    volume: '36', pages: '109374',
    authors: [
      'Zhang, X.', 'Belousoff, M. J.', 'Liang, Y. L.', 'Danev, R.', 'Sexton, P. M.',
      'Wootten, D.',
    ],
  },
  '34453129': {
    volume: '31', pages: '1061-1071',
    authors: [
      'Ma, S.', 'Chen, Y.', 'Dai, A.', 'Yin, W.', 'Guo, J.',
      'Yang, D.', 'Zhou, F.', 'Jiang, Y.', 'Wang, M. W.', 'Xu, H. E.',
    ],
  },
  '34561620': {
    volume: '31', pages: '1176-1189',
    authors: [
      'Heyder, N. A.', 'Kleinau, G.', 'Speck, D.', 'Schmidt, A.', 'Zschunke, S.',
      'Szczepek, M.', 'Bauer, B.', 'Koch, A.', 'Gallandi, M.', 'Kwiatkowski, D.',
      'Bürger, J.', 'Mielke, T.', 'Beck-Sickinger, A. G.', 'Hildebrand, P. W.', 'Spahn, C. M. T.',
      'Hilger, D.', 'Schacherl, M.', 'Biebermann, H.', 'Hilal, T.', 'Kühnen, P.',
      'Kobilka, B. K.', 'Scheerer, P.',
    ],
  },
  '35217653': {
    volume: '13', pages: '1057',
    authors: [
      'Zhao, F.', 'Zhou, Q.', 'Cong, Z.', 'Hang, K.', 'Zou, X.',
      'Zhang, C.', 'Chen, Y.', 'Dai, A.', 'Liang, A.', 'Ming, Q.',
      'Wang, M.', 'Chen, L. N.', 'Xu, P.', 'Chang, R.', 'Feng, W.',
      'Xia, T.', 'Zhang, Y.', 'Wu, B.', 'Yang, D.', 'Zhao, L.',
      'Xu, H. E.', 'Wang, M. W.',
    ],
  },
  '35333651': {
    volume: '119', pages: 'e2116506119',
    authors: [
      'Sun, B.', 'Willard, F. S.', 'Feng, D.', 'Alsina-Fernandez, J.', 'Chen, Q.',
      'Vieth, M.', 'Ho, J. D.', 'Showalter, A. D.', 'Stutsman, C.', 'Ding, L.',
      'Suter, T. M.', 'Dunbar, J. D.', 'Carpenter, J. W.', 'Mohammed, F. A.', 'Aihara, E.',
      'Brown, R. A.', 'Bueno, A. B.', 'Emmerson, P. J.', 'Moyers, J. S.', 'Kobilka, T. S.',
      'Coghlan, M. P.', 'Kobilka, B. K.', 'Sloop, K. W.',
    ],
  },
  '35739238': {
    volume: '32', pages: '761-772',
    authors: [
      'Zhao, W.', 'Han, S.', 'Qiu, N.', 'Feng, W.', 'Lu, M.',
      'Zhang, W.', 'Wang, M.', 'Zhou, Q.', 'Chen, S.', 'Xu, W.',
      'Du, J.', 'Chu, X.', 'Yi, C.', 'Dai, A.', 'Hu, L.',
      'Shen, M. Y.', 'Sun, Y.', 'Zhang, Q.', 'Ma, Y.', 'Zhong, W.',
      'Yang, D.', 'Wang, M. W.', 'Wu, B.', 'Zhao, Q.',
    ],
  },
  '39019866': {
    volume: '10', pages: '77',
    authors: [
      'Li, W.', 'Zhou, Q.', 'Cong, Z.', 'Yuan, Q.', 'Li, W.',
      'Zhao, F.', 'Xu, H. E.', 'Zhao, L. H.', 'Yang, D.', 'Wang, M. W.',
    ],
  },
}

export function comparisonCSV(pair: ExportModel[]) {
  const rows = [
    ['panel', 'pdb', 'ligand', 'receptor', 'ligand_chain', 'receptor_chains', 'method', 'resolution_angstrom',
      'modeled_ligand_ca', 'deposited_ligand_positions', 'pdb_deposited', 'pdb_released', 'published',
      'pmid', 'doi', 'paper_title', 'pdb_url', 'pubmed_url'],
    ...pair.map((m, i) => {
      const paper = papers[m.pmid]
      return [i ? 'B' : 'A', m.pdb, m.name, m.receptor, m.ligand, m.chains.split('').join(' '),
        m.method, m.resolution, m.trace?.peptide.length ?? '', m.length,
        records.find(r => r.pdb === m.pdb)!.deposited, m.released, paper.date, m.pmid, paper.doi, paper.title,
        'https://www.rcsb.org/structure/' + m.pdb, 'https://pubmed.ncbi.nlm.nih.gov/' + m.pmid + '/']
    }),
  ]
  return rows.map(row => row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(',')).join('\r\n') + '\r\n'
}

export function citations(pair: readonly Entry[], format: 'bib' | 'ris') {
  const ids = [...new Set(pair.map(m => m.pmid))]
  return ids.map(pmid => {
    const { title, journal, date, doi } = papers[pmid]
    const { volume, pages, authors } = bibliography[pmid]
    const year = date.slice(0, 4)
    const url = 'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/'
    const deposits = pair.filter(m => m.pmid === pmid).map(m => m.pdb).join(', ')
    const note = 'PMID ' + pmid + '. PDB ' + deposits
    if (format === 'bib') {
      return [
        '@article{pmid' + pmid + ',',
        '  author = {' + authors.join(' and ') + '},',
        '  title = {{' + title + '}},',
        '  journal = {' + journal + '},',
        '  year = {' + year + '},',
        '  volume = {' + volume + '},',
        '  pages = {' + pages.replace('-', '--') + '},',
        '  doi = {' + doi + '},',
        '  url = {' + url + '},',
        '  note = {' + note + '}',
        '}',
      ].join('\n') + '\n'
    }
    const [first, last] = pages.split('-')
    return [
      'TY  - JOUR', ...authors.map(author => 'AU  - ' + author),
      'TI  - ' + title, 'JO  - ' + journal, 'PY  - ' + year, 'VL  - ' + volume,
      'SP  - ' + first, ...(last ? ['EP  - ' + last] : []),
      'DO  - ' + doi, 'UR  - ' + url, 'N1  - ' + note, 'ER  -',
    ].join('\r\n') + '\r\n'
  }).join(format === 'bib' ? '\n' : '\r\n')
}
