import { incretinStudies } from '@/lib/connected-citations'

// ClinicalTrials.gov protocolSection.statusModule, ACTUAL dates only.
// Keep the citation year on the linked paper, separate from registry dates.
// Citation dates follow PubMed pubdate (month precision where no day is listed).
const records: Record<string, { start: string; primary: string; citation: string; endpoint: string }> = {
  NCT03548935: {
    start: '2018-06-04', primary: '2020-03-30', citation: '2021 Mar 18',
    endpoint: 'Percent weight change and the proportion losing at least 5% at week 68.',
  },
  NCT03552757: {
    start: '2018-06-04', primary: '2020-03-24', citation: '2021 Mar 13',
    endpoint: 'Percent weight change and the proportion losing at least 5% at week 68 with semaglutide 2.4 mg versus placebo.',
  },
  NCT03611582: {
    start: '2018-08-01', primary: '2020-03-18', citation: '2021 Apr 13',
    endpoint: 'Percent weight change and the proportion losing at least 5% at week 68.',
  },
  NCT03574597: {
    start: '2018-10-24', primary: '2023-06-21', citation: '2023 Dec 14',
    endpoint: 'Time to first cardiovascular death, nonfatal heart attack or nonfatal stroke.',
  },
  NCT03819153: {
    start: '2019-06-17', primary: '2024-01-09', citation: '2024 Jul 11',
    endpoint: 'Time to kidney failure, sustained decline of at least 50% in estimated glomerular filtration rate, or kidney or cardiovascular death.',
  },
  NCT05822830: {
    start: '2023-04-21', primary: '2024-11-13', citation: '2025 Jul 3',
    endpoint: 'Percent weight change at week 72.',
  },
  NCT03987919: {
    start: '2019-07-30', primary: '2021-01-28', citation: '2021 Aug 5',
    endpoint: 'Change in HbA1c at week 40 for tirzepatide 10 mg and 15 mg versus semaglutide.',
  },
  NCT04184622: {
    start: '2019-12-04', primary: '2022-04-01', citation: '2022 Jul 21',
    endpoint: 'Percent weight change and the proportion losing at least 5% at week 72.',
  },
  NCT04657003: {
    start: '2021-03-29', primary: '2023-03-16', citation: '2023 Aug 19',
    endpoint: 'Percent weight change and the proportion losing at least 5% at week 72.',
  },
  NCT04847557: {
    start: '2021-04-20', primary: '2024-07-02', citation: '2025 Jan 30',
    endpoint: 'Time to cardiovascular death or worsening heart failure, and change in Kansas City Cardiomyopathy Questionnaire clinical summary score at week 52.',
  },
  NCT04881760: {
    start: '2021-05-20', primary: '2022-05-16', citation: '2023 Aug 10',
    endpoint: 'Percent weight change at week 24.',
  },
  NCT04867785: {
    start: '2021-05-13', primary: '2022-07-08', citation: '2023 Aug 12',
    endpoint: 'Change in HbA1c at week 24.',
  },
  NCT05931367: {
    start: '2023-08-01', primary: '2025-11-14', citation: '2026 Nov 8',
    endpoint: 'Change in WOMAC knee pain score and percent weight change at week 68.',
  },
  NCT03548987: {
    start: '2018-06-04', primary: '2020-02-22', citation: '2021 Apr 13',
    endpoint: 'Percent weight change from week 20 to week 68.',
  },
  NCT03693430: {
    start: '2018-10-05', primary: '2021-01-29', citation: '2022 Oct',
    endpoint: 'Percent weight change and the proportion losing at least 5% at week 104.',
  },
  NCT04074161: {
    start: '2019-09-11', primary: '2021-03-27', citation: '2022 Jan 11',
    endpoint: 'Percent weight change at week 68 with semaglutide versus liraglutide.',
  },
  NCT04102189: {
    start: '2019-10-07', primary: '2022-03-25', citation: '2022 Dec 15',
    endpoint: 'Percent change in body mass index at week 68.',
  },
  NCT04788511: {
    start: '2021-03-16', primary: '2023-04-18', citation: '2023 Sep 21',
    endpoint: 'Change in Kansas City Cardiomyopathy Questionnaire clinical summary score and percent weight change at week 52.',
  },
  NCT04916470: {
    start: '2021-06-15', primary: '2023-10-11', citation: '2024 Apr 18',
    endpoint: 'Change in Kansas City Cardiomyopathy Questionnaire clinical summary score and percent weight change at week 52.',
  },
  NCT03954834: {
    start: '2019-06-03', primary: '2020-10-05', citation: '2021 Jul 10',
    endpoint: 'Change in HbA1c at week 40.',
  },
  NCT03882970: {
    start: '2019-04-01', primary: '2020-12-11', citation: '2021 Aug 14',
    endpoint: 'Change in HbA1c at week 52 for tirzepatide 10 mg and 15 mg versus insulin degludec.',
  },
  NCT03730662: {
    start: '2018-11-20', primary: '2021-01-22', citation: '2021 Nov 13',
    endpoint: 'Change in HbA1c at week 52 for tirzepatide 10 mg and 15 mg versus insulin glargine.',
  },
  NCT04039503: {
    start: '2019-08-30', primary: '2020-12-22', citation: '2022 Feb 8',
    endpoint: 'Change in HbA1c at week 40 for tirzepatide 10 mg and 15 mg versus placebo.',
  },
  NCT04537923: {
    start: '2020-10-19', primary: '2022-10-11', citation: '2023 Nov 7',
    endpoint: 'Change in HbA1c at week 52 with pooled tirzepatide doses versus mealtime insulin lispro.',
  },
  NCT04657016: {
    start: '2021-03-29', primary: '2023-04-20', citation: '2023 Nov',
    endpoint: 'Percent weight change and the proportion losing at least another 5% over 72 weeks after randomization.',
  },
  NCT04660643: {
    start: '2021-03-29', primary: '2023-04-25', citation: '2024 Jan 2',
    endpoint: 'Percent weight change from randomization at week 36 to week 88.',
  },
  NCT06354660: {
    start: '2024-04-10', primary: '2026-01-22', citation: '2026 Jun 13',
    endpoint: 'Change in HbA1c at week 40.',
  },
  NCT05929066: {
    start: '2023-07-10', primary: '2026-04-06', citation: '2026 Nov 5',
    endpoint: 'Percent weight change at week 80 in the main obesity study.',
  },
}

export const trials = incretinStudies.map(study => ({
  ...study, ...records[study.nct],
})).sort((a, b) => a.start.localeCompare(b.start))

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
