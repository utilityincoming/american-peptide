"""Refresh the PubMed snapshot with --write, or check for drift without writing.

Requires Python 3.10+ and curl. Inspect the TSV and review changes before committing.
No abstracts are distributed. Matching screens for mentions, not clinical evidence.
"""
import argparse
import csv
import json
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / 'src/app/research/citations'
FEATURED = json.loads((DIR / 'featured.json').read_text())
ALIASES = {
    'retatrutide': 'LY3437943',
    'ghk-cu': r'copper tripeptide[- ]?1|Cu[- ]?GHK|glycyl.l.histidyl.l.lysine.Cu',
    'epitalon': r'epithalon|epithalone|AEDG',
    'dsip': r'delta.sleep.inducing peptide',
    'pt-141': 'bremelanotide',
    'ss-31': 'elamipretide|bendavia',
    'vesugen': r'KED (?:peptide|tripeptide)|(?:peptide|tripeptide) KED',
}
# These abbreviations refer to unrelated models, measurements or interventions.
EXCLUDE = {
    'kpv': {'37161053', '27131731', '38041747', '29282946'},
    'tb-500': {'1977520', '40681595', '35730516'},
}
FLAGS = {
    'ErratumIn': 'Correction', 'ErratumFor': 'Correction notice',
    'RetractionIn': 'Retracted', 'RetractionOf': 'Retraction notice',
    'ExpressionOfConcernIn': 'Expression of concern',
    'CorrectedandRepublishedIn': 'Corrected republication',
}


def request(url):
    time.sleep(0.45)
    return subprocess.check_output(['curl', '-fsSL', '--retry', '3', '--max-time', '60', url])


def records(ids):
    api = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/'
    for offset in range(0, len(ids), 50):
        batch = ids[offset:offset + 50]
        suffix = ','.join(batch)
        xml = ET.fromstring(request(api + 'efetch.fcgi?db=pubmed&retmode=xml&id=' + suffix))
        summaries = json.loads(request(api + 'esummary.fcgi?db=pubmed&retmode=json&id=' + suffix))['result']
        entries = {a.findtext('.//PMID'): a for a in xml}
        for pmid in batch:
            if summaries[pmid]['uid'] != pmid or not summaries[pmid].get('title'):
                raise ValueError('Missing PubMed metadata for ' + pmid)
            yield pmid, summaries[pmid], entries[pmid]


def screen(slug, pmid, title, abstract):
    if pmid == FEATURED[slug]:
        return 'featured'
    if pmid in EXCLUDE.get(slug, set()):
        return 'unrelated abbreviation'
    pattern = slug.replace('-', '[- ]?')
    if slug in ALIASES:
        pattern += '|' + ALIASES[slug]
    for label, text in [('title', title), ('abstract', abstract)]:
        if re.search(r'\b(?:' + pattern + r')\b', text, re.I):
            return label
    return 'no explicit match'


def refresh(report):
    links = {}
    for slug, featured in FEATURED.items():
        data = json.loads((ROOT / 'data/compounds' / (slug + '.json')).read_text())
        for pmid in dict.fromkeys([featured] + [p['pmid'] for p in data['pmids']['items']]):
            links.setdefault(pmid, []).append(slug)
    output = {}
    for pmid, paper, xml in records(list(links)):
        abstract = ' '.join(''.join(node.itertext()) for node in xml.findall('.//Abstract/AbstractText'))
        title = re.sub(r'<[^>]+>', '', paper['title']).strip()
        types = [t for t in paper['pubtype'] if not t.startswith('Research Support')
                 and t not in ('Journal Article', 'English Abstract', 'Multicenter Study')]
        flags = {FLAGS[node.get('RefType')]: node.findtext('PMID') for node in
                 xml.findall('.//CommentsCorrections') if node.get('RefType') in FLAGS}
        if 'Retracted Publication' in types:
            flags.setdefault('Retracted', None)
        if 'Published Erratum' in types:
            flags.setdefault('Correction notice', None)
        pubdate, key = paper['pubdate'], paper['sortpubdate'][:10]
        if key > date.today().strftime('%Y/%m/%d') and paper.get('epubdate'):
            pubdate = paper['epubdate'] + ' (online)'
        # PubMed's sort date may refer to a different edition or early online release.
        # Zero components represent unknown precision and are never displayed.
        if paper.get('doctype') == 'chapter':
            pubdate += ' (book year)'
        year, month, day = re.match(r'^(\d{4})(?: ([A-Z][a-z]{2})\b(?: (\d{1,2})\b)?)?', pubdate).groups()
        months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
        key = f'{year}/{months.index(month) + 1 if month in months else 0:02}/{int(day or 0):02}'
        entry = dict(date=pubdate, key=key, journal=paper['source'] or paper.get('booktitle', ''), types=types)
        if flags:
            entry['notices'] = flags
        if pmid in FEATURED.values():
            if any('Retract' in f or 'concern' in f for f in flags):
                raise ValueError('Featured study needs review: ' + pmid)
            entry['title'] = title
        for slug in links[pmid]:
            reason = screen(slug, pmid, title, abstract)
            if reason not in ('featured', 'title', 'abstract'):
                entry.setdefault('held', []).append(slug)
            report.append([slug, pmid, reason, ', '.join(flags), ', '.join(types), title])
        output[pmid] = entry
    # A linked erratum must point back to the exact original, even when the
    # notice title is generic (e.g. Department of Error).
    corrections = {pmid: item.get('notices', {}).get('Correction') for pmid, item in output.items()}
    notices = list(dict.fromkeys(value for value in corrections.values() if value))
    for notice, _, article in records(notices):
        originals = {node.findtext('PMID') for node in article.findall('.//CommentsCorrections[@RefType="ErratumFor"]')}
        for pmid, linked in corrections.items():
            if linked == notice and pmid not in originals:
                raise ValueError(f'Correction {notice} does not identify original PMID {pmid}')
    return output


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    rows = []
    data = refresh(rows)
    target = DIR / 'index.json'
    if args.report:
        with args.report.open('w', newline='') as out:
            writer = csv.writer(out, delimiter='\t')
            writer.writerow(['Compound', 'PMID', 'Screen', 'Notices', 'Types', 'Title'])
            for row in rows:
                writer.writerow(["'" + s if s.startswith(('=', '+', '-', '@')) else s for s in row])
    print(len(data), 'records,', len(rows), 'compound links,', sum(len(r.get('held', [])) for r in data.values()), 'held')
    if args.write:
        target.write_text('{\n' + ',\n'.join('  "' + k + '": ' + json.dumps(v, ensure_ascii=False)
                                               for k, v in data.items()) + '\n}\n')
    elif json.loads(target.read_text()) != data:
        raise SystemExit('PubMed drift detected. Review the report before updating with --write.')
