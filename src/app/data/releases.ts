import initial from './2026.12.13.json'

export const releases = [initial]
export const current = releases[0]
export const base = 'https://americanpeptide.com/data'
export const license = 'https://creativecommons.org/licenses/by/4.0/'
export const title = 'AmericanPeptide.com Peptide Catalog'
export const citation = (version: string) =>
  `AmericanPeptide.com. ${title}, version ${version}. ${base}/${version}. CC BY 4.0 (${license}).`
