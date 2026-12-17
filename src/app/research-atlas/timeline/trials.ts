import { studies } from '@/lib/connected-citations'

// ClinicalTrials.gov protocolSection.statusModule, ACTUAL dates only.
// Keep the citation year on the linked paper, separate from registry dates.
const dates: Record<string, [string, string]> = {
  NCT03548935: ['2018-06-04', '2020-03-30'],
  NCT03552757: ['2018-06-04', '2020-03-24'],
  NCT03611582: ['2018-08-01', '2020-03-18'],
  NCT03574597: ['2018-10-24', '2023-06-21'],
  NCT03819153: ['2019-06-17', '2024-01-09'],
  NCT05822830: ['2023-04-21', '2024-11-13'],
  NCT03987919: ['2019-07-30', '2021-01-28'],
  NCT04184622: ['2019-12-04', '2022-04-01'],
  NCT04657003: ['2021-03-29', '2023-03-16'],
  NCT04847557: ['2021-04-20', '2024-07-02'],
  NCT04881760: ['2021-05-20', '2022-05-16'],
  NCT04867785: ['2021-05-13', '2022-07-08'],
  NCT05931367: ['2023-08-01', '2025-11-14'],
}

export const trials = studies.flatMap(study => {
  const pair = dates[study.nct]
  return pair ? [{ ...study, start: pair[0], primary: pair[1] }] : []
}).sort((a, b) => a.start.localeCompare(b.start))

export type Trial = typeof trials[number]

export function yearPosition(date: string) {
  const year = Number(date.slice(0, 4))
  const start = Date.UTC(year, 0)
  return year + (Date.parse(date) - start) / (Date.UTC(year + 1, 0) - start)
}

export const compounds = [...new Set(trials.flatMap(t => t.compounds))]
export const phases = [...new Set(trials.map(t => t.phase))].sort()

export function comparisonFrom(search: string) {
  const params = new URLSearchParams(search)
  const pair = params.get('compare')?.split(',')
  if (!pair || pair.length !== 2 || pair[0] === pair[1] || !pair.every(c => compounds.includes(c))) return null

  const [left, right] = pair
  const phase = params.get('phase') ?? ''
  return { left, right, phase: phases.includes(phase) ? phase : '' }
}

export function compareTrials(left: string, right: string, phase: string) {
  const shared: Trial[] = []
  const first: Trial[] = []
  const second: Trial[] = []
  for (const trial of trials) {
    if (phase && trial.phase !== phase) continue
    const a = trial.compounds.includes(left)
    const b = trial.compounds.includes(right)
    if (a && b) shared.push(trial)
    else if (a) first.push(trial)
    else if (b) second.push(trial)
  }
  return { shared, first, second }
}
