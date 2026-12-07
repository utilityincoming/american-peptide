// Fixture table for the negation-aware tier resolver (#304). Each phrase is
// read the way a monograph sentence is: `clinical` true means it should promote
// a compound to the clinical tier on its own, false means it must not.
//
// Kept in its own file so the before/after measurement in the PR can run the
// same table against the old keyword matcher.

export const TIER_FIXTURES: ReadonlyArray<readonly [phrase: string, clinical: boolean]> = [
  // Negated or absent human evidence: never clinical.
  ['Not FDA-approved; no human trials have been run.', false],
  ['No human trials have been published.', false],
  ['It was never approved for any indication.', false],
  ['Development was discontinued in humans after toxicology findings.', false],
  ['The report was not a randomized controlled trial.', false],
  ['No randomized controlled trial has tested it.', false],
  ['There is no Phase 2 data.', false],
  ['It never reached Phase 1.', false],
  ['It has not entered Phase 1.', false],
  ['The compound is yet to enter Phase 1 testing.', false],
  ['Without a randomized controlled trial, efficacy is unknown.', false],
  ['There is an absence of human studies.', false],
  ['Neither human studies nor animal data support the claim.', false],
  ['It lacks human PK data.', false],
  ['Human studies have not been conducted.', false],
  ['Human studies are lacking.', false],
  ['A Phase 1 trial was never started.', false],
  ['Phase 3 results are not yet available.', false],
  ['No Phase 3 results have been reported.', false],
  ['The figures are signals, not Phase 3 estimates.', false],
  ['Percentages are not directly comparable to STEP or SURMOUNT.', false],
  ['It failed to reach Phase 2 after rodent toxicity.', false],
  ['Zero human studies exist.', false],
  ['It was withdrawn before any human studies.', false],
  ['The evidence is preclinical; rodents and cell lines only.', false],
  ['Mechanistic work in mice suggests a role in wound healing.', false],
  // Unnegated human evidence: clinical.
  ['A Phase 2 trial reported 20% weight loss at 48 weeks.', true],
  ['In adults with obesity without diabetes, Phase 2 reported 20% weight loss.', true],
  ['In adults without diabetes (Phase 2, NCT06230523), weight fell 20%.', true],
  ['A randomized controlled trial found a modest effect.', true],
  ['It is approved in Russia for anxiety.', true],
  ['Registered as NCT01234567.', true],
  ['Phase 3 began in 2026.', true],
  ['Human studies show dose-proportional exposure.', true],
  ['Human PK was characterized in healthy volunteers.', true],
  ['It is not only preclinical; a Phase 2 trial has read out.', true],
  ['It has not advanced beyond Phase 2.', true],
  ['No serious adverse events were seen in the Phase 2 trial.', true],
  ['No animal data exist, but a Phase 1 trial enrolled 40 volunteers.', true],
  ['Not approved in the US. It is approved in Japan.', true],
  ['The SURMOUNT program reported results in 2022.', true],
  ['Phase 2 results have been published; Phase 3 has not started.', true],
  ['It reached late-stage trials before the sponsor exited.', true],
  ['Without diabetes, participants in Phase 1 lost 13%.', true],
]
