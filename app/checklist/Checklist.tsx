"use client";
import Link from "next/link";
import { useState } from "react";
import { CHECKLIST, CHECKLIST_LINE, checklistScore, type ChecklistAnswers } from "@/lib/checklist";

/** The CDC "Check Your Risk for Falling" checklist, for someone doing it alone or before the full check. */
export default function Checklist() {
  const [a, setA] = useState<ChecklistAnswers>({});
  const r = checklistScore(a);
  return (
    <div className="px-3 py-6 sm:px-8">
      <h1 className="checklist-title text-3xl font-bold">Check your risk for falling</h1>
      <p className="checklist-intro mt-3 max-w-2xl text-lg">Twelve statements from the CDC&apos;s Stay Independent brochure. Answer yes or no for each; it takes about two minutes and needs no helper. A score of {CHECKLIST_LINE} or more means you may be at risk for falling.</p>
      <div className="relative">
      <ol className="sheet checklist mt-6 divide-y-2 divide-rule p-4 sm:p-6">
        {CHECKLIST.map((q, n) => (
          <li key={q.id} className="py-4">
            <fieldset>
              <legend className="text-xl font-bold"><span className="num mr-2 text-muted">{n + 1}.</span>{q.text}</legend>
              <p className="mt-1 text-[16px] text-muted">{q.why} <span className="whitespace-nowrap font-semibold text-ink">Yes = {q.points} {q.points === 1 ? "point" : "points"}.</span></p>
              <p className="print-only hidden font-bold">{a[q.id] === undefined ? "Yes \u2610   No \u2610" : `Answer: ${a[q.id] ? "Yes" : "No"}`}</p>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-md">
                {[true, false].map((v) => (
                  <button key={String(v)} aria-pressed={a[q.id] === v} onClick={() => setA((x) => ({ ...x, [q.id]: v }))} className="btn btn-pick">{v ? "Yes" : "No"}</button>
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>
      {/* the running tally rides along the bottom edge while the list scrolls, then settles above the score; the role="status" line below speaks it */}
      <div aria-hidden="true" className="tally no-print sticky bottom-0 z-10 -mx-3 mt-4 flex items-center gap-3 border-t-2 border-ink bg-tape px-4 py-2.5 sm:mx-0 sm:border-2">
        <span className="whitespace-nowrap text-[19px] font-bold">{r.answered} of {CHECKLIST.length} answered · score {r.score}</span>
        <span className="ml-auto hidden gap-1 min-[400px]:flex">{CHECKLIST.map((q) => <span key={q.id} className={`inline-block h-4 w-2.5 border-2 border-ink ${a[q.id] === undefined ? "" : "bg-ink"}`} />)}</span>
      </div>
      </div>
      <section className="sheet mt-6 p-4 sm:p-6" aria-labelledby="score-h">
        {/* only the score and the result line are announced, not the whole section after every answer */}
        <p role="status" className="sr-only">{a && Object.keys(a).length ? (r.complete ? `Your score: ${r.score} of ${r.max}. ${r.atRisk ? `${r.score} is ${CHECKLIST_LINE} or more: you may be at risk for falling.` : `Under ${CHECKLIST_LINE}.`}` : `Score so far: ${r.score}, ${r.answered} of ${CHECKLIST.length} answered.`) : ""}</p>
        <h2 id="score-h" className="text-2xl font-bold">
          {r.complete ? `Your score: ${r.score} of ${r.max}` : `Score so far: ${r.score} (${r.answered} of ${CHECKLIST.length} answered)`}
        </h2>
        {r.complete && (
          <>
            <p className={`mt-2 text-lg font-bold ${r.atRisk ? "text-flag" : "text-held"}`}>
              {r.atRisk ? `${r.score} is ${CHECKLIST_LINE} or more: you may be at risk for falling. Talk with your doctor about it.` : `Under ${CHECKLIST_LINE}: this checklist does not point to a higher risk today.`}
            </p>
            {r.yes.length > 0 && (
              <>
                <p className="no-print mt-3 font-bold">Your yes answers, to bring to the appointment:</p>
                <ul className="no-print mt-1 list-disc space-y-1 pl-6">{r.yes.map((q) => <li key={q.id}>{q.text}</li>)}</ul>
              </>
            )}
            <p className="no-print mt-4">The full check adds the strength and balance tests doctors use, timed and scored, with a sheet for the doctor.</p>
            <div className="no-print mt-4 flex flex-wrap gap-3">
              <Link href="/check" className="btn btn-primary">Do the full check with a helper</Link>
              <button className="btn btn-plain" onClick={() => window.print()}>Print this checklist</button>
            </div>
          </>
        )}
        <p className="mt-4 text-[16px] text-muted">From the CDC STEADI Stay Independent brochure, a validated self-assessment (Rubenstein et al., Journal of Safety Research 2011). A screening aid, not a diagnosis.</p>
      </section>
    </div>
  );
}
