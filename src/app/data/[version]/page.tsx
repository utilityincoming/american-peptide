import { notFound } from 'next/navigation'
import { Dataset } from '../Dataset'
import { base, releases } from '../releases'

type Props = { params: Promise<{ version: string }> }
export const dynamicParams = false
export const generateStaticParams = () => releases.map(({ version }) => ({ version }))

export async function generateMetadata({ params }: Props) {
  const { version } = await params
  return {
    title: 'Peptide catalog dataset · ' + version,
    description: `Download version ${version} of the American Peptide catalog in CSV, JSON or NDJSON. Review the field definitions and cite this release.`,
    alternates: { canonical: base + '/' + version },
  }
}

export default async function Snapshot({ params }: Props) {
  const { version } = await params
  const release = releases.find(r => r.version === version)
  if (!release) notFound()
  return <Dataset release={release} />
}
