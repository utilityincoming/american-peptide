export const fixtures = {
  'Draft Storefront — High Friction': `<h1>Summit Research LLC · Reference catalog</h1>
<p>Our best-in-class standard treats arthritis and relieves pain.</p>
<p>Clinically proven.</p>
FAQ — Ask about a dosing schedule.
Product record — Batch pending · HPLC
<a href="/reports/sample.pdf">View COA</a>
Footer — For research use only. Shipping policy · support@summit.example`,
  'Draft Storefront — RUO Baseline': `Summit Analytical LLC · Reference catalog
For research use only. Not for human use.
Access restricted to qualified researchers aged 21+.
Reference material · Glycine · CAS 56-40-6
Molecular weight 75.07 g/mol · Formula C2H5NO2
Lot ID: GLY-2411 · Test date: 2026-11-04 · HPLC and LC-MS
[Lot COA](https://summit.example/reports/GLY-2411.pdf)
FAQ · Shipping policy · Refund policy
14 Harbor Street, Boston, MA 02110 · support@summit.example`,
}
export const groups = [
  'Therapeutic & clinical claims',
  'Dosing & administration',
  'RUO & corporate disclosures',
  'Lot & COA integrity',
  'Catalog framing',
]
export const weights = [30, 25, 20, 15, 10]
export const deductions = { blocker: 50, review: 20, info: 5 }
type Severity = keyof typeof deductions
type Finding = {
  category: string
  severity: Severity
  line: number | null
  excerpt: string
  action: string
}
const scans: [number, Severity, RegExp, string][] = [
  [
    0,
    'blocker',
    /\b(?:treat(?:s|ing|ment)?|cur(?:e[sd]?|ing)|diagnos(?:is|tic|e[sd]?|ing)|prevent(?:s|ive|ion|ing)?|therap(?:y|eutic)|mitigates?|heals?)\b/gi,
    'Replace health claims with “Reference material for laboratory research only.”',
  ],
  [
    0,
    'blocker',
    /\b(?:(?:reliev\w*|reduc\w*|eas\w*|manag\w*) (?:\w+ ){0,2}(?:pain|symptoms?|inflammation|anxiety|blood sugar)|(?:pain|symptom) relief|weight loss)\b/gi,
    'Describe the measured analytical properties only.',
  ],
  [
    1,
    'blocker',
    /\b(?:dos(?:e[sd]?|ing|age)|injection[s]?|inject(?:ed|ing)?|administ(?:er\w*|ration)|subcutaneous\w*|intramuscular\w*|(?:once|twice|\d+(?:\.\d+)?\s*(?:mg|mcg|ml)) (?:a day|per day|daily|weekly|every \d+ hours?)|(?:personal|your|my) protocol)\b/gi,
    'Remove personal use instructions and retain the material specification.',
  ],
  [
    1,
    'review',
    /\b(?:reconstitut\w*|mix with|add bacteriostatic water)\b/gi,
    'Remove preparation instructions for end users.',
  ],
  [
    4,
    'review',
    /\b(?:best(?:-in-class)?|unmatched|highest|ultimate|purest|number one|superior)\b/gi,
    'Replace rankings with documented lot measurements.',
  ],
  [
    4,
    'blocker',
    /\b(?:(?:clinically|medically)[ -](?:proven|tested|approved)|(?:doctors?|physicians?|clinicians?|FDA)[ -](?:approved|recommended|endorsed)|(?:endorsed|recommended) by doctors)\b/gi,
    'Remove implied endorsements and cite the analytical report.',
  ],
]
const required: [number, Severity, RegExp, string][] = [
  [2, 'blocker', /\bresearch[ -]use[ -]only\b/i, 'State “For research use only.”'],
  [
    2,
    'blocker',
    /\b(?:not (?:intended )?for|no) human (?:use|consumption|administration)/i,
    'State “Not for human use.”',
  ],
  [
    2,
    'review',
    /\b[\w&.-]+ (?:LLC|Inc|Ltd|Corp|Corporation|Limited|LLP|GmbH)\b/i,
    'Identify the legal entity.',
  ],
  [
    2,
    'review',
    /\b\d{1,6} [\w .'-]{1,70}\b(?:st|street|road|rd|ave|avenue|drive|dr|way|lane|ln|blvd|boulevard|suite)\b/i,
    'List a physical business address.',
  ],
  [
    2,
    'review',
    /[\w.+-]{1,64}@[\w.-]{1,255}\.\w+|\d{3}[) .-]+\d{3}[ .-]\d{4}/,
    'Provide a support email or phone number.',
  ],
  [2, 'review', /\b(?:refunds?|returns?)\b/i, 'Reference the refund policy.'],
  [2, 'review', /\bshipping\b/i, 'Reference the shipping policy.'],
  [
    2,
    'info',
    /18\+|21\+|age (?:gate|verification)|qualified (?:researchers|professionals)|at least (?:18|21)/i,
    'Document age or qualification restrictions.',
  ],
  [
    3,
    'review',
    /(?:test(?:ed|ing)?(?: date)?|date of (?:test|analysis)|analysis date)\s*[:–-]?\s*(?:\d|[a-z]{3,9} \d)/i,
    'Include the lot test date.',
  ],
  [3, 'review', /\b(?:HPLC|UPLC|LC[- ]?MS|mass spectrometry|NMR)\b/i, 'Name the analytical method.'],
  [4, 'review', /\bCAS(?: RN| number| no\.?)?\s*[:#]?\s*\d{2,7}-\d\d-\d\b/i, 'Include a CAS number.'],
  [4, 'info', /\b(?:MW|molecular (?:weight|mass))\s*[:=]?\s*\d/i, 'Provide molecular weight.'],
  [4, 'info', /\b(?:sequence|formula)\s*[:=]?\s*[a-z0-9]{2,}/i, 'Reference the sequence or formula.'],
]
export function audit(snapshot: string, target = '') {
  const findings: Finding[] = []
  const lots = new Set<string>(),
    links = new Set<string>()
  const add = (
    i: number,
    severity: Severity,
    action: string,
    line: number | null = null,
    excerpt = 'Missing',
  ) => findings.push({ category: groups[i], severity, line, excerpt, action })
  const source = snapshot.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, (s) =>
    s.replace(/[^\r\n]/g, ''),
  )
  const plain = source
    .replace(/<[^<>]*>/g, (s) => s.replace(/[^\r\n]/g, ' '))
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/[ \t]+/g, ' ')
  const raw = source.split(/\r\n?|\n/)
  plain.split(/\r\n?|\n/).forEach((line, index) => {
    for (const [i, level, re, action] of scans)
      for (const match of line.matchAll(re)) {
        if (i === 1 && /(?:not (?:intended )?for|no) human $/i.test(line.slice(0, match.index))) continue
        add(i, level, action, index + 1, match[0])
      }
    for (const m of line.matchAll(
      /\b(?:lot|batch)\b(?:[ -]?(?:id|no\.?|number))?\s*[:#-]?\s*([a-z0-9][\w.-]{2,})/gi,
    ))
      if (/\d/.test(m[1])) lots.add(m[1])
    for (const m of raw[index].matchAll(
      /href\s*=\s*["']?([^"'\s>]+)|\]\(([^)]+)\)|(?<![\w./%-])((?:https?:\/\/|\.?\/)?[\w./%-]+\.pdf(?:[?#][^\s<]*)?)/gi,
    )) {
      const path = (m[1] || m[2] || m[3]).replace(/&amp;/gi, '&')
      // A minified storefront may put policy links and the COA on the same line.
      const label = m[1]
        ? raw[index].slice(m.index + m[0].length).match(/^[^>]*>([^<]*)/)?.[1]
        : m[2]
          ? raw[index].slice(0, m.index).split('[').pop()
          : ''
      if (
        !/\.pdf|\bcoa\b|certificate/i.test(path) &&
        !/\bcoa\b|certificate of analysis/i.test(label ?? '')
      )
        continue
      let resolved
      try {
        const relative = !/^https?:\/\//i.test(path)
        const url = relative ? new URL(path, target) : new URL(path)
        if (
          !/^https?:$/.test(url.protocol) ||
          !/^.+\.pdf$/i.test(url.pathname.slice(1)) ||
          path.startsWith('#')
        )
          throw Error()
        resolved = url.href
        if (relative) add(3, 'info', 'Use an absolute PDF URL.', index + 1, path)
      } catch {
        add(3, 'review', 'Provide a valid PDF URL or a base URL for relative paths.', index + 1, path)
      }
      links.add(resolved || path)
      if (/(?:^|[^a-z])(?:sample|test|final)(?:[^a-z]|$)/i.test(path.split(/[?#]/)[0].split('/').pop()!))
        add(3, 'review', 'Replace placeholder filenames with lot-specific reports.', index + 1, path)
    }
  })
  if (!lots.size) add(3, 'review', 'Specify a lot or batch ID containing a digit.')
  if (!links.size) add(3, 'review', 'Provide a lot-specific COA PDF link.')
  for (const [i, level, re, action] of required) if (!re.test(plain)) add(i, level, action)
  const scores = groups.map((category) =>
    Math.max(
      0,
      100 -
        findings.filter((f) => f.category === category).reduce((n, f) => n + deductions[f.severity], 0),
    ),
  )
  return {
    target,
    version: '1.0.0',
    lots: [...lots],
    links: [...links],
    scores,
    groups,
    weights,
    deductions,
    score: Math.round(scores.reduce((n, s, i) => n + s * weights[i], 0) / 100),
    blockers: findings.filter((f) => f.severity === 'blocker').length,
    findings,
    checklist: [...new Set(findings.map((f) => f.action))],
  }
}
export async function dossier(snapshot: string, target: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(snapshot))
  const sha256 = Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('')
  const data = { ...audit(snapshot, target), timestamp: new Date().toISOString(), sha256 }
  const escape = (s: string) => s.replace(/[\\|<>\[\]*_`]/g, '\\$&').replace(/[\r\n]/g, ' ')
  const markdown = [
    '# Readiness dossier',
    data.timestamp,
    'Target URL — ' + escape(target || 'Unspecified'),
    'SHA-256 — ' + sha256,
    'Rule set ' + data.version,
    `Score ${data.score}/100 · ${data.blockers} blockers`,
    'Heuristic checks only. Underwriters and platforms make independent decisions.',
    ...groups.map((g, i) => `${g} — ${data.scores[i]}/100 (${weights[i]}%)`),
    'Lots — ' + data.lots.join(', '),
    'COA references — ' + escape(data.links.join(', ')),
    [
      '| Category | Severity | Line | Match | Action |',
      '|---|---|---|---|---|',
      ...data.findings.map(
        (f) =>
          `| ${f.category} | ${f.severity} | ${f.line ?? '—'} | ${escape(f.excerpt)} | ${f.action} |`,
      ),
    ].join('\n'),
    '## Remediation checklist',
    ...data.checklist.map((a) => '- [ ] ' + a),
  ].join('\n\n')
  return { data, markdown }
}
