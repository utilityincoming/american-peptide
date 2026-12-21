import Link from 'next/link'
import TrialSearch from './TrialSearch'

const link = 'text-accent underline underline-offset-4'

export default function TrialsPage() {
  return (
    <TrialSearch>
      <section id="reading-a-trial" aria-labelledby="trial-guide" className="reference-panel mb-6 scroll-mt-24 space-y-2 text-sm leading-relaxed text-ink-muted">
        <h2 id="trial-guide" className="font-serif text-xl font-semibold text-ink">How to read a trial record</h2>
        <p>
          The <Link className={link} href="/glossary/clinical-phase">clinical phase</Link> describes
          the research stage. Recruitment status tells you whether the study is enrolling people.
          A completed study can have negative findings or no posted results.
        </p>
        <details>
          <summary className="cursor-pointer py-2 font-semibold text-ink">STEP 1 example · Two primary endpoints</summary>
          <div className="max-w-prose space-y-3 pt-2">
            <p>
              The <a className={link} href="https://clinicaltrials.gov/study/NCT03548935">STEP 1 registry record (NCT03548935)</a>,
              last updated on <time dateTime="2021-11-19">November 19, 2021</time>, describes a
              Phase 3 <Link className={link} href="/glossary/randomized-controlled-trial">randomized trial</Link>.
              Adults with overweight or obesity and without diabetes received semaglutide or a{' '}
              <Link className={link} href="/glossary/placebo">placebo</Link>. Both groups received lifestyle support.
            </p>
            <p>Each primary <Link className={link} href="/glossary/endpoint">endpoint</Link> asks a different question about weight at week 68.</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>What was the average percentage change from each participant’s starting weight?</li>
              <li>What proportion of participants lost at least 5% of their starting weight?</li>
            </ul>
            <p>
              An average cannot tell you how many people reached the threshold. Compare the registered
              measures with the <a className={link} href="https://pubmed.ncbi.nlm.nih.gov/33567185/">published results</a>.
              Check who knew each assignment under <Link className={link} href="/glossary/double-blind">masking</Link> and
              review <Link className={link} href="/glossary/adverse-event">adverse events</Link> separately.
            </p>
            <Link className={link} href="/learn/evidence-hierarchy">What different levels of evidence can tell you</Link>
          </div>
        </details>
      </section>
    </TrialSearch>
  )
}
