import Link from "next/link";
import v from "@/data/validation.json";
import { Feet } from "@/components/Feet";
import { Room } from "@/components/Room";
import { ChairStandFigure, DoorNote, Hallway } from "@/components/Figure";
import { Logo } from "@/components/Logo";
import { AllParts } from "@/components/Nav";
import { BALANCE_STAGES, nextSteps, score, type Input } from "@/lib/steadi";

// An example check, scored by the same code the check uses.
const EXAMPLE: Input = { age: 76, sex: "female", answers: { fell: true, unsteady: false, worry: true }, chairStands: 8, balance: [10, 10, 6.2, null] };

const PARTS_AT_HOME = [
  { name: "Three questions", where: "Door note", time: "1 minute", picture: <DoorNote />, you: "Answer yes or no: fallen in the past year, feel unsteady, worry about falling.", helper: "Reads them out if that helps." },
  { name: "Chair stand", where: "Chair", time: "30 seconds", picture: <ChairStandFigure still />, you: "Arms crossed, stand up fully and sit down as many times as you can between \u201cGo\u201d and \u201cStop\u201d.", helper: "Stands beside the chair and taps a large button for each full stand." },
  { name: "Balance", where: "Counter", time: "4 × 10 seconds", picture: <span className="grid grid-cols-4 gap-1 pb-2 [&_svg]:h-auto [&_svg]:w-14">{BALANCE_STAGES.map((b, i) => <Feet key={b.n} stage={i} />)}</span>, you: "Hold four foot positions, each harder than the last. The test stops at the first one you can\u2019t hold.", helper: "Holds your arm into position, lets go, and presses a button if your feet move." },
  { name: "Walking test", where: "Hallway", time: "optional, under a minute", picture: <Hallway />, you: "Timed Up and Go: stand up from a chair, walk 10 feet at your normal pace, turn, walk back and sit down.", helper: "Walks beside you, presses Go and Stop, and watches how you walk and turn." },
];

export default function Home() {
  const r = score(EXAMPLE);
  const ask = nextSteps({ answers: EXAMPLE.answers, chairBelow: r.chairBelow, tandemFail: r.tandemFail, flags: r.flags }).filter((s) => s.for === "doctor").slice(0, 3);
  const rows = [
    ["Three key questions", "Yes to 2 of 3 (fallen, worried)", true],
    ["30-second chair stand", `${EXAMPLE.chairStands} stands; CDC line ${r.chairCutoff}`, r.chairBelow],
    ["4-stage balance", "Held 2 of 4; tandem 6.2 s", r.tandemFail],
  ] as const;
  return (
    <div>
      {/* the first screen: the room. Each object is a station of the check. */}
      <section aria-labelledby="home-h" className="bg-wall text-white">
        <div className="mx-auto max-w-[1500px] px-4 pt-4 pb-2 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div className="max-w-3xl">
              <p className="flex items-center gap-3 text-xl font-bold"><Logo size={40} />SteadyHome</p>
              <h1 id="home-h" className="mt-2 text-3xl font-bold sm:text-4xl">A 10-minute fall-risk check, room by room</h1>
              <p className="mt-2 text-xl">For older adults and the family member who helps them: the CDC STEADI tests doctors use, read out, timed and scored at home.</p>
            </div>
            <Link href="/check/" className="btn tape min-h-16 px-8 text-xl hover:underline">Start at the door</Link>
          </div>
        </div>
        <div className="overflow-hidden bg-desk">
          <Room className="hidden h-[min(56.25vw,calc(100svh-180px))] min-h-[380px] w-full sm:block" />
          <div className="sm:hidden"><Room half="left" className="h-auto w-full" /><Room half="right" className="h-auto w-full" /></div>
        </div>
      </section>
      <section className="border-b-[3px] border-ink bg-desk">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <p className="mb-4 text-lg">You need a sturdy chair without arms, about 10 minutes, and someone to stand next to you. Free, no account, nothing leaves this device. No helper today? <Link href="/checklist/" className="font-bold text-act underline hover:decoration-2">Answer the CDC&apos;s 12-question checklist</Link> on your own first.</p>
          <AllParts />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="max-w-3xl">
          <h2 className="text-3xl font-bold">What you take to the doctor</h2>
          <p className="mt-4 text-xl">SteadyHome reads out the same three questions, chair stand and balance test doctors use (CDC STEADI), times them, scores them, prints a sheet to take to the next appointment, and then plans a first week of strength, balance and walking matched to the result. <Link href="/plan/" className="font-bold text-act underline hover:decoration-2">See the activity plan</Link></p>
        </div>
        {/* the example sheet, held on the fridge door with a magnet */}
        <div className="relative mt-8 rounded-[14px] border-[3px] border-ink bg-[#e6e9e8] p-3 sm:p-8 sm:pl-16">
          <span aria-hidden="true" className="absolute top-10 left-5 hidden h-40 w-3 bg-ink sm:block" />
          <span aria-hidden="true" className="absolute -top-2 left-1/2 h-6 w-6 -translate-x-1/2 rounded-full border-2 border-ink bg-tape" />
        <figure className="sheet mx-auto min-w-0 max-w-3xl p-4 sm:p-6" aria-labelledby="ex-cap">
          <figcaption id="ex-cap" className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink pb-2">
            <span className="font-bold">Example summary sheet</span><span className="text-[16px] text-muted">age 76, female</span>
          </figcaption>
          <p className="mt-3 text-xl font-bold">{r.flags} results to talk about with your doctor</p>
          <table className="mt-3 w-full text-left text-[17px]">
            <caption className="sr-only">Example results</caption>
            <tbody>
              {rows.map(([t, res, flag]) => (
                <tr key={t} className="border-b-2 border-rule align-top"><th scope="row" className="py-2 pr-3 font-bold">{t}</th><td className="py-2 pr-3">{res}</td><td className={`whitespace-nowrap py-2 font-bold ${flag ? "text-flag" : "text-held"}`}>{flag ? "Talk about it" : "Fine"}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 font-bold">Ask your doctor</p>
          <ul className="mt-1 list-disc space-y-1 pl-6 text-[17px]">{ask.map((s) => <li key={s.text}>{s.text}</li>)}</ul>
        </figure>
        </div>
      </section>

      <section className="border-y-[3px] border-ink bg-sheet">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-3xl font-bold">What happens in the check</h2>
          <p className="mt-2 text-muted">Four stops around the room, in this order. The helper&apos;s part is at the bottom of each, in orange.</p>
          <ol className="mt-6 grid gap-x-4 gap-y-8 md:grid-cols-2 lg:grid-cols-4">
            {PARTS_AT_HOME.map((p) => (
              <li key={p.name} className="flex flex-col border-t-[6px] border-tape">
                <div className="flex h-44 items-end justify-center overflow-hidden bg-desk pt-2 [&>svg]:max-h-40">{p.picture}</div>
                <h3 className="mt-3 text-xl font-bold">{p.name}<span className="block text-[17px] font-normal text-muted">{p.where} · {p.time}</span></h3>
                <p className="mt-2 flex-1 pb-3"><span className="sr-only">You do: </span>{p.you}</p>
                <p className="card-helper"><span className="who">Helper</span>{p.helper}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* the back wall again: a notice pinned up (why) and the phone on the counter (what it does) */}
      <section className="bg-wall text-white" aria-label="Why do it, and what the phone does">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-2 lg:gap-12">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <svg viewBox="0 0 150 110" role="img" aria-label="Four people, one of them marked in yellow: more than one in four older people fall each year" className="h-auto w-44 shrink-0">
              <rect x="2" y="2" width="146" height="106" fill="#fff" stroke="#12181b" strokeWidth="3" />
              {[0, 1, 2, 3].map((k) => (
                <g key={k} transform={`translate(${22 + k * 32} 24)`}>
                  {k === 3 && <rect x="-14" y="-10" width="28" height="76" fill="#f2c230" />}
                  <circle cx="0" cy="4" r="8" fill="#f3c9a3" stroke="#12181b" strokeWidth="2" />
                  <rect x="-8" y="14" width="16" height="26" fill={k === 3 ? "#12181b" : "#0e4a50"} />
                  <rect x="-7" y="40" width="5" height="22" fill="#12181b" /><rect x="2" y="40" width="5" height="22" fill="#12181b" />
                </g>
              ))}
            </svg>
            <div className="min-w-0">
              <h2 className="text-3xl font-bold">Why do it</h2>
              <p className="mt-4">More than one in four people aged 65 and older fall each year, fewer than half tell their doctor, and falls lead to about 4.5 million emergency department visits a year among older people (CDC). The checks take minutes but mostly happen in clinics, if at all.</p>
            </div>
          </div>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <svg viewBox="0 0 150 110" role="img" aria-label="A phone standing on the kitchen counter" className="h-auto w-44 shrink-0">
              <rect x="0" y="84" width="150" height="14" fill="#f7f3ea" stroke="#12181b" strokeWidth="3" /><rect x="6" y="98" width="138" height="12" fill="#d9d2c3" stroke="#12181b" strokeWidth="2" />
              <rect x="49" y="10" width="52" height="74" rx="6" fill="#12181b" /><rect x="54" y="18" width="42" height="56" fill="#7fb7bd" />
              <text x="75" y="51" textAnchor="middle" fontSize="13" fontWeight="700" fill="#12181b">{(v.test.recall * 100).toFixed(0)}%</text>
            </svg>
            <div className="min-w-0">
              <h2 className="text-3xl font-bold">What the phone does</h2>
              <p className="mt-4">Held against the chest or worn at the waist, it counts stands and watches for a step. On research volunteers it was never tuned on, it found <strong className="num">{(v.test.recall * 100).toFixed(0)}%</strong> of real sit-to-stand and stand-to-sit movements. The helper&apos;s count is still the score. <Link href="/accuracy" className="inline-block min-h-11 py-2 font-bold text-white underline decoration-tape decoration-[3px] hover:decoration-[5px]">How accurate is it?</Link></p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
