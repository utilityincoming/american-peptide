import type { Metadata } from 'next'
import { CATALOG_PAGE_DEFAULT, CATALOG_PAGE_MAX } from '@/lib/catalog-v2'
import Link from 'next/link'
import { ArrowRight, Code2, Database, Scale, Zap } from 'lucide-react'
import { CATALOG_COUNT } from '@/lib/peptides'
import { SITE_SHARE_IMAGE } from '@/lib/share-image'

import example from './catalog.generated.json'

if (CATALOG_COUNT !== 116) {
  throw new Error(`Expected 116 listed catalog records, found ${CATALOG_COUNT}. Review the release before building.`)
}

const SITE = 'https://americanpeptide.com'

export const metadata: Metadata = {
  title: 'Peptide Catalog API — For Developers',
  description:
    'Free, open peptide reference data via a simple JSON API. Query the AmericanPeptide catalog by category, research area, or slug — PubChem-enriched chemistry, sequences, and identifiers under CC BY 4.0.',
  alternates: { canonical: `${SITE}/developers` },
  openGraph: {
    images: [SITE_SHARE_IMAGE],
    title: 'Developers — Open Peptide Catalog API',
    description:
      'Free, open peptide reference data via a simple JSON API. CC BY 4.0.',
    url: `${SITE}/developers`,
    type: 'website',
  },
}

const endpoints = [
  {
    method: 'GET',
    path: '/api/v2/catalog',
    desc: 'v2 (recommended). List entries in slug order. Example request is /api/v2/catalog?limit=25. Follow pagination.nextOffset with the same filters until it is null. The page limit is 100.',
  },
  {
    method: 'GET',
    path: '/api/catalog',
    desc: 'v1 (stable, unpaginated). List all peptides. Supports query filters (below).',
  },
  {
    method: 'GET',
    path: '/api/catalog/{slug}',
    desc: 'A single peptide by slug, e.g. /api/catalog/semaglutide.',
  },
  {
    method: 'GET',
    path: '/catalog/{slug}.md',
    desc: 'A single peptide as clean markdown — token-efficient for LLMs and agents.',
  },
  {
    method: 'GET',
    path: '/llms.txt',
    desc: 'Curated markdown index of the whole site (llmstxt.org convention).',
  },
  {
    method: 'GET',
    path: '/llms-full.txt',
    desc: 'The entire catalog as one markdown document.',
  },
  {
    method: 'MCP',
    path: '/api/mcp',
    desc: 'Remote MCP server (Streamable HTTP) — connect from Claude, ChatGPT, or Cursor.',
  },
  {
    method: 'GET',
    path: '/.well-known/mcp/server-card.json',
    desc: 'MCP Server Card (SEP-2127) — the MCP server, transport, and tool list for agent discovery.',
  },
  {
    method: 'GET',
    path: '/openapi.json',
    desc: 'OpenAPI 3.1 description of this API — import into Swagger, Postman, or an agent toolchain.',
  },
  {
    method: 'POST',
    path: '/api/keys',
    desc: 'Self-serve a free API key — higher rate + daily limits. Returned once.',
  },
  {
    method: 'GET',
    path: '/api/keys',
    desc: 'Your key’s tier, limits, and usage (authenticate with the key itself).',
  },
]

const params = [
  { name: 'category', desc: 'Filter by catalog category id (e.g. metabolic).' },
  { name: 'area', desc: 'Filter by research-area slug. Example request is /api/catalog?area=weight-loss.' },
  { name: 'fda', desc: 'Set to true to return only FDA-approved peptides.' },
  { name: 'q', desc: 'Search names, aliases, and descriptions. Example request is /api/catalog?q=Ozempic.' },
]

const features = [
  {
    Icon: Database,
    title: 'PubChem-enriched',
    body: 'Each entry carries mechanism, sequence, molecular weight/formula, identifiers (CAS, PubChem CID), plus editorial background, research findings, and FAQs.',
  },
  {
    Icon: Zap,
    title: 'No key required',
    body: 'Open GET endpoints with permissive CORS — call directly from a browser, server, or notebook.',
  },
  {
    Icon: Scale,
    title: 'CC BY 4.0',
    body: 'Free to use and redistribute with attribution back to AmericanPeptide.com.',
  },
]

export default function DevelopersPage() {
  return (
    <div className="min-h-screen bg-surface text-ink">
      {/* ── Breadcrumb ── */}
      <header className="flex items-center gap-2 border-b border-hairline px-4 py-3 md:px-6">
        <span className="flex items-center gap-1.5 text-sm font-medium">
          <Code2 className="h-4 w-4 text-accent" />
          Developers
        </span>
      </header>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden border-b border-hairline px-6 py-16 md:px-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(126,224,181,0.10) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative mx-auto max-w-5xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/[0.08] px-3.5 py-1 text-[11px] font-medium text-accent">
            <Database className="h-3 w-3" />
            Open data · CC BY 4.0
          </div>
          <h1 className="mb-4 max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight md:text-5xl">
            The open peptide
            <span className="bg-gradient-to-r from-[var(--hue-green)] via-[var(--hue-mint)] to-[var(--hue-green)] bg-clip-text text-transparent">
              {' catalog API'}
            </span>
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-ink-subtle md:text-lg">
            The API provides {CATALOG_COUNT} catalog entries as structured JSON,
            with mechanism, sequence, and PubChem-enriched chemistry. No key, no signup. Free to embed with attribution.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/catalog"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#7EE0B5] px-5 py-2.5 text-sm font-semibold text-[#0E1512] transition-colors hover:bg-[#A6F0CC]"
            >
              Browse the catalog
              <ArrowRight className="h-4 w-4" />
            </Link>
            {/* A filtered example: the query param makes the endpoint return
                JSON even on a direct click (bare navigations redirect to docs),
                and shows a small preview rather than the full dump. */}
            <a
              href="/api/catalog?area=weight-loss&fda=true"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-hairline-strong px-5 py-2.5 text-sm font-medium text-ink/60 transition-colors hover:border-ink/20 hover:text-ink"
            >
              <Code2 className="h-4 w-4" />
              View live JSON
            </a>
          </div>
        </div>
      </section>

      <section className="px-6 py-12 md:px-10">
        <div className="mx-auto max-w-5xl space-y-12">
          {/* Features */}
          <div className="grid gap-4 sm:grid-cols-3">
            {features.map(({ Icon, title, body }) => (
              <div
                key={title}
                className="rounded-2xl border border-hairline bg-fill p-5"
              >
                <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-accent/20 bg-accent/10 text-accent">
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <h2 className="mb-1.5 text-sm font-semibold">{title}</h2>
                <p className="text-xs leading-relaxed text-ink-subtle">{body}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-sm text-ink-muted">
            <Link className="text-accent underline" href="/data">Download and cite the dataset</Link>
            <p>Self-host with Node.js 24+ and <code>npm ci</code>. See the{' '}
              <a className="text-accent underline" href="https://github.com/utilityincoming/american-peptide#quick-start">repository quick start</a> and code licence.</p>
          </div>

          {/* Endpoints */}
          <div>
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Endpoints
            </h2>
            <p className="mb-4 text-sm text-ink-muted">
              v1 stays available for at least 12 months after deprecation notice. Removing or renaming fields, changing their types or meaning, or changing default pagination requires a new major version.
            </p>
            <div className="overflow-hidden rounded-2xl border border-hairline">
              {endpoints.map((e, i) => (
                <div
                  key={e.path}
                  className={
                    'flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:gap-4 ' +
                    (i > 0 ? 'border-t border-hairline' : '')
                  }
                >
                  <div className="flex items-center gap-3">
                    <span className="rounded border border-accent/25 bg-accent/[0.08] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent">
                      {e.method}
                    </span>
                    <code className="font-mono text-sm text-ink/85">
                      {e.path}
                    </code>
                  </div>
                  <span className="text-xs text-ink-subtle sm:ml-auto sm:text-right">
                    {e.desc}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Query params */}
          <div>
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Query parameters
              <span className="ml-2 font-normal normal-case tracking-normal text-ink-subtle">
                (list endpoint)
              </span>
            </h2>
            <div className="space-y-2">
              {params.map((p) => (
                <div
                  key={p.name}
                  className="flex flex-col gap-1 rounded-xl border border-hairline bg-fill px-4 py-3 sm:flex-row sm:items-baseline sm:gap-4"
                >
                  <code className="font-mono text-sm text-accent">
                    {p.name}
                  </code>
                  <span className="text-xs text-ink-subtle">{p.desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Example */}
          <div>
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Example
            </h2>
            <code className="block mb-3 break-all">GET /api/catalog?area=weight-loss&amp;fda=true</code>
            <pre id="catalog-example" tabIndex={0} className="max-h-[32rem] overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-hairline bg-code p-5 font-mono text-[12px] leading-relaxed text-ink/75">
              {JSON.stringify(example, null, 2)}
            </pre>
          </div>

          {/* Markdown for AI agents */}
          <div>
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Markdown for AI agents
            </h2>
            <div className="rounded-2xl border border-hairline bg-fill p-6">
              <p className="mb-3 text-sm leading-relaxed text-ink/60">
                Every catalog page has a markdown twin — append{' '}
                <code className="font-mono text-[13px] text-accent">.md</code>{' '}
                to any peptide URL (e.g.{' '}
                <a
                  href="/catalog/semaglutide.md"
                  className="font-mono text-[13px] text-accent underline-offset-2 hover:underline"
                >
                  /catalog/semaglutide.md
                </a>
                ) for the same facts at a fraction of the tokens.{' '}
                <a
                  href="/llms.txt"
                  className="font-mono text-[13px] text-accent underline-offset-2 hover:underline"
                >
                  /llms.txt
                </a>{' '}
                is a curated index of the site for agent discovery, and{' '}
                <a
                  href="/llms-full.txt"
                  className="font-mono text-[13px] text-accent underline-offset-2 hover:underline"
                >
                  /llms-full.txt
                </a>{' '}
                packs the full catalog into one document for retrieval pipelines.
              </p>
              <p className="text-xs leading-relaxed text-ink-subtle">
                All markdown responses embed the canonical URL and CC BY 4.0
                attribution, and send CORS-open headers — cite
                AmericanPeptide.com when content travels.
              </p>
            </div>
          </div>

          {/* Authentication & limits */}
          <div>
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Authentication & limits
            </h2>
            <div className="rounded-2xl border border-hairline bg-fill p-6">
              <p className="mb-4 text-sm leading-relaxed text-ink/60">
                The API works with no key at the Anonymous tier. Want
                higher limits? Mint a free key — no signup — and send it with
                each request:
              </p>
              <pre tabIndex={0} className="mb-4 overflow-x-auto rounded-xl border border-hairline bg-code p-4 font-mono text-[12px] leading-relaxed text-ink/75">
                {`# Get a free key (save it — shown once)
curl -X POST https://americanpeptide.com/api/keys

# Use it on any endpoint
curl https://americanpeptide.com/api/catalog?fda=true \\
  -H "Authorization: Bearer amp_sk_…"

# Check your usage
curl https://americanpeptide.com/api/keys \\
  -H "Authorization: Bearer amp_sk_…"`}
              </pre>
              <div className="overflow-hidden rounded-xl border border-hairline">
                <div className="grid grid-cols-3 gap-2 border-b border-hairline px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  <span>Tier</span>
                  <span className="text-right">Per minute</span>
                  <span className="text-right">Per day</span>
                </div>
                {[
                  { tier: 'Anonymous', min: '30', day: '1,000' },
                  { tier: 'Free (with key)', min: '120', day: '10,000' },
                ].map((row, i) => (
                  <div
                    key={row.tier}
                    className={
                      'grid grid-cols-3 gap-2 px-4 py-2.5 text-sm ' +
                      (i > 0 ? 'border-t border-hairline ' : '') +
                      'text-ink/75'
                    }
                  >
                    <span>{row.tier}</span>
                    <span className="text-right font-mono">{row.min}</span>
                    <span className="text-right font-mono">{row.day}</span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-ink-subtle">
                There is no paid tier: the anonymous and free-key caps above limit
                running costs, and the Agent&apos;s 5-question daily cap returns a
                cited reference fallback, not a checkout.
              </p>
              <p className="mt-4 text-xs leading-relaxed text-ink-subtle">
                Every response carries{' '}
                <code className="font-mono text-[11px] text-ink/60">
                  RateLimit-*
                </code>{' '}
                and{' '}
                <code className="font-mono text-[11px] text-ink/60">
                  X-Quota-Remaining
                </code>{' '}
                headers so you always know your remaining budget. Keys also work
                with the MCP server. Send your key as a Bearer token to the MCP
                endpoint to connect at your tier.
              </p>
            </div>
          </div>

          {/* MCP server */}
          <div id="mcp">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Connect via MCP
            </h2>
            <div className="rounded-2xl border border-hairline bg-fill p-6">
              <p className="mb-4 text-sm leading-relaxed text-ink/60">
                AmericanPeptide.com is also a remote{' '}
                <a
                  href="https://modelcontextprotocol.io"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent underline underline-offset-2"
                >
                  MCP server
                </a>
                . Connect it to Claude, ChatGPT, Cursor, or any MCP client and
                your AI gets live tools for catalog search, full peptide
                references, research-area guides, head-to-head comparisons, and
                grounded lookups against ClinicalTrials.gov, PubMed, PubChem,
                and UniProt — every result with a canonical link back here.
              </p>
              <pre tabIndex={0} className="overflow-x-auto rounded-xl border border-hairline bg-code p-4 font-mono text-[12px] leading-relaxed text-ink/75">
                {`# Endpoint (Streamable HTTP, no auth)
https://americanpeptide.com/api/mcp

# Claude Code
claude mcp add --transport http american-peptide \\
  https://americanpeptide.com/api/mcp

# Any HTTP client: list the tools
curl -s https://americanpeptide.com/api/mcp \\
  -H 'content-type: application/json' \\
  -H 'accept: application/json, text/event-stream' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`}
              </pre>
              <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>
                  Every tool is read-only. The four database lookups are marked
                  open-world: they query public registries live, so answers can
                  change.
                </li>
                <li>
                  Data tools declare an output schema and return{' '}
                  <code className="font-mono text-[12px]">structuredContent</code>, with the
                  same data as JSON text. <code className="font-mono text-[12px]">get_peptide</code>{' '}
                  returns the markdown reference as text and its identifiers (CID, UniProt,
                  CAS, sequence, links) as structured content. The comparison and
                  research-area guides are markdown only.
                </li>
                <li>
                  <code className="font-mono text-[12px]">search_peptides</code> returns
                  up to {CATALOG_PAGE_DEFAULT} results per call ({CATALOG_PAGE_MAX} with{' '}
                  <code className="font-mono text-[12px]">limit</code>), ordered by slug.
                  Pass <code className="font-mono text-[12px]">nextOffset</code> back as{' '}
                  <code className="font-mono text-[12px]">offset</code>. When nothing
                  matches, it suggests the closest catalog names.
                </li>
                <li>
                  PubMed results label each article as primary research, a review,
                  commentary, a preprint or a retraction, from NLM publication types.
                  ClinicalTrials.gov results are registry records with registered
                  dates, not findings.
                </li>
                <li>
                  Catalog content is CC BY 4.0: cite AmericanPeptide.com and link the
                  canonical URL each result carries. Records from PubMed,
                  ClinicalTrials.gov, PubChem and UniProt stay under their own terms.
                </li>
              </ul>
            </div>
          </div>

          {/* Related tools & methodology */}
          <div>
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Bench tools &amp; verification standard
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <Link
                href="/methodology"
                className="group rounded-2xl border border-hairline bg-fill p-5 transition-colors hover:border-accent/25 hover:bg-fill-strong"
              >
                <h3 className="mb-1.5 flex items-center justify-between text-sm font-semibold text-ink">
                  Methodology &amp; Evidence Standard
                  <ArrowRight className="h-3.5 w-3.5 text-accent transition-transform group-hover:translate-x-0.5" />
                </h3>
                <p className="text-xs leading-relaxed text-ink-subtle">
                  How catalog chemistry is cross-checked against PubChem and claims are tiered under the Validation Tier Schema.
                </p>
              </Link>
              <Link
                href="/tools/coa-decoder"
                className="group rounded-2xl border border-hairline bg-fill p-5 transition-colors hover:border-accent/25 hover:bg-fill-strong"
              >
                <h3 className="mb-1.5 flex items-center justify-between text-sm font-semibold text-ink">
                  COA Decoder
                  <ArrowRight className="h-3.5 w-3.5 text-accent transition-transform group-hover:translate-x-0.5" />
                </h3>
                <p className="text-xs leading-relaxed text-ink-subtle">
                  Deterministic Certificate of Analysis grader and salt-aware MS cross-check (also exposed via MCP as analyze_coa).
                </p>
              </Link>
              <Link
                href="/tools/design-lab"
                className="group rounded-2xl border border-hairline bg-fill p-5 transition-colors hover:border-accent/25 hover:bg-fill-strong"
              >
                <h3 className="mb-1.5 flex items-center justify-between text-sm font-semibold text-ink">
                  Sequence Design Lab
                  <ArrowRight className="h-3.5 w-3.5 text-accent transition-transform group-hover:translate-x-0.5" />
                </h3>
                <p className="text-xs leading-relaxed text-ink-subtle">
                  Compute molecular weight, isoelectric point (pI), net charge, GRAVY hydropathy, and synthesis-difficulty flags.
                </p>
              </Link>
            </div>
          </div>

          {/* License */}
          <div className="rounded-2xl border border-hairline bg-fill p-6">
            <div className="mb-3 flex items-center gap-2">
              <Scale className="h-4 w-4 text-accent" />
              <h2 className="text-sm font-semibold">License & attribution</h2>
            </div>
            <p className="mb-3 text-sm leading-relaxed text-ink/60">
              The catalog data is offered under{' '}
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline underline-offset-2"
              >
                Creative Commons Attribution 4.0
              </a>
              . You may use, adapt, and redistribute it — including commercially
              — provided you credit AmericanPeptide.com with a
              link back to the source.
            </p>
            <p className="text-xs leading-relaxed text-ink-subtle">
              Reference data is for research and educational use only. It is not
              medical advice, a dosing protocol, or an offer for sale, and
              should be independently validated before any experimental use.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
