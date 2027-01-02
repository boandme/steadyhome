"use client";
import { Route, StationIcon } from "@/components/Route";
import { apiFetch, BASE_PATH } from "@/lib/api-client";
import { recheckDate, recheckIcs } from "@/lib/reminder";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BALANCE_STAGES, KEY_QUESTIONS, TUG_LINE, chairCutoff, nextSteps, type Answers, type Finding, type Sex } from "@/lib/steadi";
import { TransitionDetector, BalanceMonitor } from "@/lib/detector";
import { motionSupported, requestMotion, listenMotion, say, beep } from "@/lib/motion";
import { Feet } from "@/components/Feet";
import { ChairStandFigure, DoorNote, HelperFigure, Hallway } from "@/components/Figure";
import { partFromQuery } from "@/lib/stations";

/** A Timed Up and Go under 4 seconds is not humanly possible (3 m out, a turn, 3 m back, sitting): a mis-tap. */
const TUG_TOO_FAST = 4;
type Result = { findings: Finding[]; summary: string; flags: number; chairCutoff: number | null; chairBelow: boolean | null; tandemFail: boolean | null; tugSlow: boolean | null; screenPositive: boolean };
const STEPS = ["Before you start", "Three questions", "Chair stand", "Balance", "Walking test", "Summary for the doctor"];

/** The helper's part of a card: always at the bottom, in the helper's own colour. */
function Helper({ children }: { children: React.ReactNode }) {
  return <div className="card-helper"><span className="who">Helper</span>{children}</div>;
}

export default function Check() {
  const [step, setStep] = useState(0);
  const [age, setAge] = useState("");
  const [sexPick, setSex] = useState<"female" | "male" | "">("");
  const sex = sexPick || "female";
  const [helper, setHelper] = useState(false);
  const [answers, setAnswers] = useState<Answers>({ fell: null, unsteady: null, worry: null });
  const [sensor, setSensor] = useState<"off" | "on" | "unavailable" | "denied">("off");
  // chair stand
  const [phase, setPhase] = useState<"ready" | "count" | "run" | "done">("ready");
  const [left, setLeft] = useState(30);
  const [taps, setTaps] = useState(0);
  const [phoneStands, setPhoneStands] = useState(0);
  const [finalCount, setFinalCount] = useState("");
  const [usedArms, setUsedArms] = useState(false);
  // balance
  const [stage, setStage] = useState(0);
  const [times, setTimes] = useState<(number | null)[]>([null, null, null, null]);
  const [balPhase, setBalPhase] = useState<"ready" | "run" | "stopped">("ready");
  const [balLeft, setBalLeft] = useState(10);
  const [moveFlag, setMoveFlag] = useState(false);
  const [sway, setSway] = useState<(number | null)[]>([null, null, null, null]);
  // timed up and go (optional)
  const [tugPhase, setTugPhase] = useState<"ready" | "run" | "done">("ready");
  const [tug, setTug] = useState<number | null>(null);
  const [tugNow, setTugNow] = useState(0);
  const tugStart = useRef(0);
  const [result, setResult] = useState<Result | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  const timers = useRef<number[]>([]);
  const stopSensor = useRef<(() => void) | null>(null);
  const t0 = useRef(0);
  const tapsRef = useRef(0);

  const moved = useRef(false);
  useEffect(() => {
    window.scrollTo(0, 0);
    // After the first render, a new step or balance position moves focus to its heading, so keyboard and
    // screen-reader users start at the step instead of the top of the page.
    if (!moved.current) { moved.current = true; return; }
    const h = document.querySelector<HTMLElement>("main h1");
    if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  }, [step, stage]);
  // when the 30 seconds end, the controls under the keyboard user's focus disappear: start them at the count
  useEffect(() => { if (phase === "done") document.getElementById("chair-done")?.focus({ preventScroll: true }); }, [phase]);
  // During the 3-second "Get ready" the start button is gone and the tap button is still off, so focus waits on the
  // countdown line (read out once); on "Go" the tap button turns on and keyboard and screen-reader users land on it.
  useEffect(() => {
    if (phase === "count") document.getElementById("chair-count")?.focus({ preventScroll: true });
    if (phase === "run") document.getElementById("chair-tap")?.focus({ preventScroll: true });
  }, [phase]);
  // the same for balance: the start button and then the red button disappear, so focus follows the clock and then the result
  useEffect(() => {
    if (balPhase === "run") document.getElementById("bal-moved")?.focus({ preventScroll: true });
    if (balPhase === "stopped") document.getElementById("bal-held")?.focus({ preventScroll: true });
    // after Redo, the button that was pressed is gone: go back to the start button
    if (balPhase === "ready" && document.activeElement === document.body) document.getElementById("bal-start")?.focus({ preventScroll: true });
  }, [balPhase]);
  useEffect(() => { if (tugPhase === "ready" && document.activeElement === document.body) document.getElementById("tug-go")?.focus({ preventScroll: true }); }, [tugPhase]);
  const clear = () => { timers.current.forEach((t) => clearInterval(t)); timers.current = []; stopSensor.current?.(); stopSensor.current = null; };
  useEffect(() => clear, []);

  const enableSensor = async () => {
    if (!motionSupported()) { setSensor("unavailable"); return; }
    const access = await requestMotion();
    if (access !== "granted") { setSensor(access); return; }
    // confirm samples actually arrive (desktop browsers expose the API but never fire it)
    let got = false;
    const stop = listenMotion(() => { got = true; });
    setTimeout(() => { stop(); setSensor(got ? "on" : "unavailable"); }, 800);
  };

  // ---------- keep timed tests honest ----------
  // Keep the screen on during a timed test (a phone in a pocket would otherwise lock), and if the page is hidden anyway
  // (screen locked, a call, another app) stop the test unsaved: timers and the motion sensor pause while hidden.
  const [interrupted, setInterrupted] = useState(false);
  const running = phase === "count" || phase === "run" || balPhase === "run" || tugPhase === "run";
  useEffect(() => {
    if (!running) return;
    let lock: { release: () => Promise<void> } | null = null;
    let gone = false;
    const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock;
    wl?.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => {});
    const vis = () => {
      if (document.visibilityState !== "hidden") return;
      clear(); stopSensor.current?.(); stopSensor.current = null;
      if (phase === "count" || phase === "run") setPhase("ready");
      if (balPhase === "run") setBalPhase("ready");
      if (tugPhase === "run") { setTug(null); setTugPhase("ready"); }
      setInterrupted(true);
    };
    document.addEventListener("visibilitychange", vis);
    return () => { gone = true; document.removeEventListener("visibilitychange", vis); void lock?.release().catch(() => {}); };
  }, [running, phase, balPhase, tugPhase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (running) setInterrupted(false); }, [running]);

  // ---------- chair stand ----------
  const startChair = () => {
    clear(); window.scrollTo(0, 0); setTaps(0); tapsRef.current = 0; setPhoneStands(0); setFinalCount(""); setUsedArms(false);
    setPhase("count"); let c = 3; setLeft(30);
    say("Arms crossed. Ready."); beep(660);
    const cd = window.setInterval(() => {
      c--; if (c > 0) { beep(660); return; }
      clearInterval(cd); beep(990, 300); say("Go"); setPhase("run"); t0.current = performance.now();
      if (sensor === "on") {
        let det: TransitionDetector | null = null; let fs = 60;
        stopSensor.current = listenMotion((s) => {
          if (!det) det = new TransitionDetector(fs);
          if (det.push(s.x, s.y, s.z) !== null) setPhoneStands(Math.ceil(det.events.length / 2));
        }, (hz) => { fs = hz; });
      }
      const run = window.setInterval(() => {
        const l = Math.max(0, 30 - (performance.now() - t0.current) / 1000);
        setLeft(l);
        if (l <= 0) { clearInterval(run); stopSensor.current?.(); stopSensor.current = null; beep(440, 500); say("Stop"); setPhase("done"); }
      }, 100);
      timers.current.push(run);
    }, 1000);
    timers.current.push(cd);
  };
  const tap = () => { if (phase !== "run") return; tapsRef.current++; setTaps(tapsRef.current); beep(1200, 60); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.code === "Space" && phase === "run") { e.preventDefault(); tap(); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });
  useEffect(() => { if (phase === "done") setFinalCount(String(taps > 0 ? taps : phoneStands)); }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- balance ----------
  const startStage = () => {
    clear(); window.scrollTo(0, 0); setMoveFlag(false); setBalPhase("run"); setBalLeft(10); say("Ready, begin"); beep(990, 200);
    const start = performance.now();
    let mon: BalanceMonitor | null = null; let fs = 60;
    if (sensor === "on") stopSensor.current = listenMotion((s) => { if (!mon) mon = new BalanceMonitor(fs); mon.push(s.x, s.y, s.z); if (mon.moved) setMoveFlag(true); }, (hz) => { fs = hz; });
    const iv = window.setInterval(() => {
      const l = Math.max(0, 10 - (performance.now() - start) / 1000); setBalLeft(l);
      if (l <= 0) { finishStage(10, mon); clearInterval(iv); }
    }, 100);
    timers.current.push(iv);
    stageStart.current = start; monRef.current = () => mon;
  };
  const stageStart = useRef(0);
  const monRef = useRef<() => BalanceMonitor | null>(() => null);
  const finishStage = (held: number, mon: BalanceMonitor | null) => {
    clear(); say(held >= 10 ? "Stop. Well done." : "Stop."); beep(440, 300);
    setTimes((t) => t.map((x, i) => (i === stage ? +held.toFixed(1) : x)));
    if (mon) setSway((s) => s.map((x, i) => (i === stage ? +(mon.sway * 1000).toFixed(0) : x)));
    setBalPhase("stopped");
  };
  const feetMoved = () => { if (balPhase === "run") finishStage((performance.now() - stageStart.current) / 1000, monRef.current()); };

  // ---------- timed up and go ----------
  const startTug = () => {
    clear(); window.scrollTo(0, 0); setTug(null); say("Go"); beep(990, 200);
    tugStart.current = performance.now(); setTugNow(0); setTugPhase("run");
    const iv = window.setInterval(() => setTugNow((performance.now() - tugStart.current) / 1000), 100);
    timers.current.push(iv);
  };
  const stopTug = () => { clear(); beep(440, 300); setTug(+((performance.now() - tugStart.current) / 1000).toFixed(1)); setTugPhase("done"); };

  // ---------- results ----------
  const finish = async (tugSeconds: number | null = tug) => {
    setErr(null);
    try {
      const r = await apiFetch("/api/score", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ age: Number(age), sex, answers, chairStands: finalCount === "" ? null : Number(finalCount), usedArms, balance: times, tug: tugSeconds }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error);
      setResult(j); setStep(5);
      // saving is separate: a browser that blocks storage (or a broken saved value) must not hide the summary or fail silently
      try {
        let hist: unknown[] = [];
        try { const old = JSON.parse(localStorage.getItem("steadyhome.v1") ?? "[]"); if (Array.isArray(old)) hist = old; } catch { /* unreadable: start again */ }
        hist.push({ at: new Date().toISOString(), age: Number(age), sex, answers, chairStands: finalCount === "" ? null : Number(finalCount), usedArms, balance: times, sway, tug: tugSeconds, flags: j.flags, cutoff: j.chairCutoff });
        localStorage.setItem("steadyhome.v1", JSON.stringify(hist.slice(-100)));
        setUnsaved(false);
      } catch { setUnsaved(true); }
    } catch (e) { setErr((e as Error).message); }
  };

  const ageOk = Number(age) >= 18 && Number(age) <= 110;
  const countOk = finalCount === "" || (Number.isInteger(Number(finalCount)) && Number(finalCount) >= 0 && Number(finalCount) <= 60);
  const stageDone = times[stage] !== null;
  const stoppedEarly = stageDone && (times[stage] as number) < 10;

  const reset = () => { setQ(0); setStep(0); setPhase("ready"); setStage(0); setTimes([null, null, null, null]); setBalPhase("ready"); setTug(null); setTugPhase("ready"); setResult(null); };

  const goal = useRef<number | null>(null);
  // a station in the room opens the check at its part (after "Before you start", which every check needs)
  useEffect(() => { goal.current = partFromQuery(new URLSearchParams(window.location.search).get("part")); }, []);
  const afterStart = () => { const g = goal.current; goal.current = null; setStep(g ?? 1); };
  const [q, setQ] = useState(0);
  const answer = (id: keyof Answers, v: boolean) => {
    setAnswers((a) => ({ ...a, [id]: v }));
    if (q < KEY_QUESTIONS.length - 1) { setQ(q + 1); window.setTimeout(() => document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true }), 0); }
    else setStep(2);
  };
  const back = () => {
    if (step === 1 && q > 0) { setQ(q - 1); return; }
    if (step === 3 && stage > 0 && balPhase !== "run") { setStage(stage - 1); setBalPhase("ready"); return; }
    if (step > 0) { if (step === 2) setQ(KEY_QUESTIONS.length - 1); setStep(step - 1); }
  };
  const ROOMS = ["Chair, with the helper", "Door note", "Chair", "Counter", "Hallway", "Fridge door"];
  const card = "card mx-auto max-w-2xl lg:max-w-5xl";

  return (
    <div className="pb-12">
      {/* where you are in the house, and the way back */}
      <nav aria-label="Where you are in the check" className="no-print border-b-[3px] border-ink bg-sheet">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
          {step > 0 && step < 5 && !running && <button type="button" className="btn btn-plain min-w-24 max-sm:!px-4" onClick={back}>Back</button>}
          <p className="min-w-0 flex-1 font-bold max-sm:text-[18px] max-sm:leading-snug">Part {step + 1} of {STEPS.length}: {STEPS[step]}<span className="font-normal text-muted"> · {ROOMS[step]}</span></p>
          <div className="w-full pb-1"><Route steps={STEPS} current={step} /></div>
        </div>
      </nav>

      <div className="px-4 pt-6">
      {interrupted && !running && <p className="helper mx-auto mb-4 max-w-2xl font-bold" role="status">The test stopped because the screen locked or the page was left. Nothing from it was saved: start that test again.</p>}
      {step === 0 && (
        <section className={card}>
           <div className="grid gap-5 p-5 sm:p-8 lg:grid-cols-[minmax(0,2fr)_3fr] lg:items-start lg:gap-10">
            <div className="flex flex-col items-center lg:pt-2">
              <HelperFigure />
              {/* on wide screens, what to have ready fills the column under the drawing (the same facts are in the steps) */}
              <div className="mt-8 hidden w-full max-w-xs lg:block">
                <p className="font-bold">What you need</p>
                <ul className="mt-3 space-y-4">
                  <li className="flex items-center gap-4"><StationIcon id="chair" /><span>A sturdy chair without arms, against a wall</span></li>
                  <li className="flex items-center gap-4"><StationIcon id="start" /><span>A helper standing right next to you</span></li>
                  <li className="flex items-center gap-4"><StationIcon id="walk" /><span>For the walking test: a mark 10 feet (3 m) away</span></li>
                </ul>
              </div>
            </div>
            <div className="min-w-0 space-y-5">
            <h1 className="text-2xl font-bold sm:text-3xl">Before you start</h1>
            <p className="text-2xl">Put a sturdy chair without arms against a wall.</p>
            <p>The check takes about 10 minutes: three questions, a 30-second chair stand and four balance positions.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="font-bold">Age<input className="field num" type="number" inputMode="numeric" min={18} max={110} value={age} onChange={(e) => setAge(e.target.value)} /></label>
              <label className="font-bold">Sex (for the CDC score table)<select className="field" value={sexPick} onChange={(e) => setSex(e.target.value as "female" | "male")}><option value="" disabled>Choose</option><option value="female">Female</option><option value="male">Male</option></select></label>
            </div>
            <details className="border-2 border-rule p-4">
              <summary className="cursor-pointer font-bold hover:underline">Optional: let the phone help</summary>
              <p className="mt-2">Hold the phone flat against your chest under your crossed arms, or put it in a front pocket or waistband. It counts stands and watches for foot movement. The helper&apos;s count is the one that goes on the sheet.</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button className="btn btn-plain" onClick={enableSensor} disabled={sensor === "on"}>{sensor === "on" ? "Phone sensor on" : "Turn on the phone sensor"}</button>
                <span role="status" className="text-flag">{sensor === "unavailable" ? "No motion sensor here (common on computers). The helper can count instead." : sensor === "denied" ? "Motion access was not allowed. To use the sensor, reload the page and choose Allow. The helper can count instead." : ""}</span>
              </div>
            </details>
            <button className="btn btn-primary min-h-16 w-full text-xl" disabled={!helper || !ageOk || !sexPick} onClick={afterStart}>{goal.current ? `Next: ${STEPS[goal.current].toLowerCase()}` : "Next: three questions"}</button>
            {!helper && ageOk && sexPick && <p className="text-muted">Tick the helper box below to go on. No helper today? <Link href="/checklist" className="font-bold text-act underline hover:decoration-2">Answer the 12-question checklist</Link> on your own instead.</p>}
            {(age === "" || (ageOk && !sexPick)) && <p className="text-muted">Enter the age and sex of the person doing the check: the CDC chair-stand line depends on both.</p>}
            {age !== "" && !ageOk && <p className="text-flag">Enter an age between 18 and 110.</p>}
            </div>
          </div>
          <Helper>
            <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 h-7 w-7 shrink-0 accent-[#ffffff]" checked={helper} onChange={(e) => setHelper(e.target.checked)} /><span><strong>I will stand right next to them</strong> during the chair stand and balance tests, ready to steady them. (CDC asks the tester to stand next to the person for safety.)</span></label>
          </Helper>
        </section>
      )}

      {step === 1 && (() => {
        const k = KEY_QUESTIONS[q];
        return (
          <section className={card}>
             <div className="grid gap-5 p-5 sm:p-8 lg:grid-cols-[minmax(0,2fr)_3fr] lg:items-start lg:gap-10">
              <div className="flex justify-center lg:pt-2"><DoorNote /></div>
              <div className="min-w-0 space-y-5">
              <h1 className="text-2xl font-bold sm:text-3xl">Question <span className="num">{q + 1}</span> of 3</h1>
              <p className="text-3xl font-bold leading-snug">{k.text}</p>
              <p className="text-muted">Answer for the past 12 months. These are the questions CDC asks doctors to ask every older adult once a year.</p>
              <div className="grid gap-3">
                {[true, false].map((v) => (
                  <button key={String(v)} aria-pressed={answers[k.id] === v} onClick={() => answer(k.id, v)} className="btn btn-pick min-h-16 w-full text-2xl">{v ? "Yes" : "No"}</button>
                ))}
              </div>
              </div>
            </div>
            <Helper><p>Read the question out if that helps, and let them answer in their own words.</p></Helper>
          </section>
        );
      })()}

      {step === 2 && (
        <>
          {phase === "ready" && (
            <section className={card}>
               <div className="grid gap-5 p-5 sm:p-8 lg:grid-cols-[minmax(0,2fr)_3fr] lg:items-start lg:gap-10">
                <div className="flex justify-center lg:pt-2"><ChairStandFigure /></div>
                <div className="min-w-0 space-y-5">
                <h1 className="text-2xl font-bold sm:text-3xl">30-second chair stand</h1>
                <p className="text-2xl">Arms crossed, stand up fully and sit down, until &ldquo;Stop&rdquo;.</p>
                <button className="btn btn-primary min-h-16 w-full text-xl" onClick={startChair}>Start: 3, 2, 1, Go</button>
                <ol className="list-decimal space-y-1 pl-6 text-[19px]">
                  <li>Sit in the middle of the chair, feet flat on the floor.</li>
                  <li>Cross your arms at the wrists, hands on the opposite shoulders.</li>
                  <li>On &ldquo;Go&rdquo;, stand all the way up, then sit back down. Keep going until &ldquo;Stop&rdquo;.</li>
                </ol>
                <button className="btn btn-plain" onClick={() => setStep(3)}>Skip this test</button>
                </div>
              </div>
              <Helper>
                <ul className="list-disc space-y-1 pl-6">
                  <li>Stand next to the chair.</li>
                  <li>Tap the big button (or press the space bar) each time they come to a full stand.</li>
                  <li>If they need their arms to stand, stop. The score is 0.</li>
                </ul>
              </Helper>
            </section>
          )}
          {(phase === "count" || phase === "run") && (
            /* while it runs, the timer is the whole screen and the helper's tap button is its lower half */
            <section className="fixed inset-0 z-50 flex flex-col bg-wall text-white" aria-label="Chair stand running">
              <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
                <h1 className="sr-only">30-second chair stand</h1>
                <p id="chair-count" tabIndex={-1} className="num text-[min(30vw,220px)] font-bold leading-none focus:outline-none" aria-live="off">{phase === "count" ? <span className="text-[min(14vw,110px)]">Get ready</span> : <>{Math.ceil(left)}<span className="ml-3 align-middle text-3xl font-normal">seconds left</span></>}</p>
                <div className="mt-6 h-4 w-full max-w-xl bg-wall-dark" aria-hidden="true"><div className="h-4 bg-tape" style={{ width: `${(left / 30) * 100}%` }} /></div>
                {sensor === "on" && <p className="mt-4 text-xl">Phone count: <strong className="num">{phoneStands}</strong></p>}
              </div>
              <button id="chair-tap" onClick={tap} disabled={phase !== "run"} className="flex h-[44svh] w-full flex-col items-center justify-center border-t-4 border-ink bg-helper text-white hover:underline disabled:opacity-60">
                <span className="text-2xl font-bold">Helper: tap each full stand</span>
                <span className="sr-only">Tap for each full stand: </span><span className="num text-[min(24vw,160px)] font-bold leading-none">{taps}</span><span className="text-2xl">stands</span>
              </button>
            </section>
          )}
          {phase === "done" && (
            <section className={card}>
              <div className="space-y-4 p-5 sm:p-8">
                <h1 className="text-2xl font-bold sm:text-3xl">30-second chair stand</h1>
                <p id="chair-done" className="text-3xl focus:outline-none" tabIndex={-1}>Helper count: <strong className="num">{taps}</strong>{sensor === "on" && <> · phone count: <strong className="num">{phoneStands}</strong></>}</p>
                {sensor === "on" && taps > 0 && Math.abs(taps - phoneStands) >= 2 && <p className="helper">The counts differ. Trust the helper; the phone can miss quick stands.</p>}
                <label className="block font-bold">Number of full stands in 30 seconds<span className="block font-normal text-muted">Change it if a tap was missed or doubled.</span><input className="field num mt-2 block max-w-40 text-2xl" type="number" min={0} max={60} value={finalCount} onChange={(e) => setFinalCount(e.target.value)} /></label>
                {!countOk && <p className="text-flag" role="alert">Enter a whole number of stands from 0 to 60.</p>}
                <label className="flex min-h-12 items-center gap-3"><input type="checkbox" className="h-7 w-7 accent-[#0e4a50]" checked={usedArms} onChange={(e) => setUsedArms(e.target.checked)} />Needed arms to stand up</label>
                <button className="btn btn-primary min-h-16 w-full text-xl" disabled={!countOk} onClick={() => setStep(3)}>Next: balance</button>
                <button className="btn btn-plain" onClick={() => setPhase("ready")}>Redo</button>
              </div>
            </section>
          )}
        </>
      )}

      {step === 3 && (
        <>
          {balPhase !== "run" && (
            <section className={card}>
               <div className="grid gap-5 p-5 sm:p-8 lg:grid-cols-[minmax(0,2fr)_3fr] lg:items-start lg:gap-10">
                <div className="flex justify-center lg:pt-2"><Feet stage={stage} large /></div>
                <div className="min-w-0 space-y-5">
                <h1 className="text-2xl font-bold sm:text-3xl">Balance: position <span className="num">{stage + 1}</span> of 4, {BALANCE_STAGES[stage].name.toLowerCase()}</h1>
                {balPhase === "ready" && <>
                  <p className="text-2xl">Hold this position for 10 seconds without moving your feet.</p>
                  <button id="bal-start" className="btn btn-primary min-h-16 w-full text-xl" onClick={startStage}>Steady? Start 10 seconds</button>
                  <p className="text-[19px]">{BALANCE_STAGES[stage].how} You can hold your arms out or move your body, but don&apos;t move your feet. Eyes open, no cane or walker.</p>
                </>}
                {balPhase === "stopped" && (
                  <div className="space-y-4">
                    <p id="bal-held" className="text-3xl focus:outline-none" tabIndex={-1}>Held <strong><span className="num">{times[stage]?.toFixed(1)}</span> s</strong>{sway[stage] !== null && <span className="text-xl text-muted"> · movement level <span className="num">{sway[stage]}</span> mg</span>}</p>
                    {stoppedEarly ? <p className="you">Under 10 seconds, so the test stops here, as the CDC protocol says.</p> : stage < 3 ? <p className="text-xl">Well held. On to the next position.</p> : <p className="text-xl">All four positions done.</p>}
                    {!stoppedEarly && stage < 3 ? <button className="btn btn-primary min-h-16 w-full text-xl" onClick={() => { setStage(stage + 1); setBalPhase("ready"); }}>Next position</button>
                      : <button className="btn btn-primary min-h-16 w-full text-xl" onClick={() => setStep(4)}>Next: walking test</button>}
                    <button className="btn btn-plain" onClick={() => { setTimes((t) => t.map((x, i) => (i === stage ? null : x))); setBalPhase("ready"); }}>Redo</button>
                  </div>
                )}
                {err && <p className="bg-flag-soft p-3 text-flag" role="alert">{err}</p>}
                </div>
              </div>
              {balPhase === "ready" && <Helper><p>Hold their arm while they get into position, let go when they&apos;re steady, and stay ready to help. Press the red button if their feet move or they grab for support.</p></Helper>}
            </section>
          )}
          {balPhase === "run" && (
            <section className="fixed inset-0 z-50 flex flex-col bg-wall text-white" aria-label="Balance position running">
              <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
                <h1 className="text-2xl font-bold">{BALANCE_STAGES[stage].name}: hold still. Helper, stay close.</h1>
                <p className="num mt-4 text-[min(30vw,220px)] font-bold leading-none" aria-live="off">{balLeft.toFixed(1)}<span className="ml-3 align-middle text-3xl font-normal">s left</span></p>
                <div className="mt-6 h-4 w-full max-w-xl bg-wall-dark" aria-hidden="true"><div className="h-4 bg-tape" style={{ width: `${(balLeft / 10) * 100}%` }} /></div>
                {moveFlag && <p className="tape mt-4 px-4 py-2 text-xl font-bold">The phone felt a big movement. Did the feet move?</p>}
              </div>
              <div className="border-t-4 border-ink bg-helper p-4">
                <p className="mb-2 text-center text-xl font-bold text-white">Helper</p>
                <button id="bal-moved" className="btn min-h-[22svh] w-full border-4 border-white bg-flag text-2xl text-white hover:underline" onClick={feetMoved}>Feet moved or needed support</button>
              </div>
            </section>
          )}
        </>
      )}

      {step === 4 && (
        <>
          {tugPhase !== "run" && (
            <section className={card}>
               <div className="grid gap-5 p-5 sm:p-8 lg:grid-cols-[minmax(0,2fr)_3fr] lg:items-start lg:gap-10">
                <div className="flex justify-center lg:pt-2"><Hallway /></div>
                <div className="min-w-0 space-y-5">
                <h1 className="text-2xl font-bold sm:text-3xl">Walking test: Timed Up and Go</h1>
                {tugPhase === "ready" && <>
                  <p className="text-2xl">Stand up, walk to the mark, turn, walk back and sit down.</p>
                  <button id="tug-go" className="btn btn-primary min-h-16 w-full text-xl" onClick={startTug}>Go: start timing</button>
                  <p className="text-[19px]">Optional, the third STEADI test. You need a chair, a mark on the floor 10 feet (3 meters) away, and room to turn. Sit back in the chair (arms on the chair are fine for this one). Wear your usual shoes and use your cane or walker if you normally do. On &ldquo;Go&rdquo;, walk at your normal pace.</p>
                  <button className="btn btn-plain" onClick={() => { setTug(null); void finish(null); }}>Skip this test</button>
                </>}
                {tugPhase === "done" && tug !== null && (
                  <div className="space-y-4">
                    <p className="text-3xl">Took <strong><span className="num">{tug.toFixed(1)}</span> s</strong>.</p>
                    {tug < TUG_TOO_FAST ? (
                      <p className="bg-flag-soft p-3 text-flag" role="alert">That is faster than anyone can stand up, walk 10 feet, turn, walk back and sit down (it takes most people 7 seconds or more). Stop may have been tapped by mistake, so please redo it.</p>
                    ) : (
                      <p className={tug >= TUG_LINE ? "you" : "text-xl"}>{tug >= TUG_LINE ? `That is ${TUG_LINE} seconds or more, the CDC line for a higher risk of falling.` : `Under the CDC line of ${TUG_LINE} seconds.`}</p>
                    )}
                    {tug >= TUG_TOO_FAST && <button autoFocus className="btn btn-primary min-h-16 w-full text-xl" onClick={() => void finish(tug)}>See the summary</button>}
                    <button autoFocus={tug < TUG_TOO_FAST} className={tug < TUG_TOO_FAST ? "btn btn-primary min-h-16 w-full text-xl" : "btn btn-plain"} onClick={() => { setTug(null); setTugPhase("ready"); }}>Redo</button>
                  </div>
                )}
                {err && <p className="bg-flag-soft p-3 text-flag" role="alert">{err}</p>}
                </div>
              </div>
              {tugPhase === "ready" && <Helper><p>Walk beside them, ready to steady them. Press Go as you say it, and press Stop the moment they are sitting back down. Watch how they walk and turn: slow steps, shuffling or losing balance are worth telling the doctor.</p></Helper>}
            </section>
          )}
          {tugPhase === "run" && (
            <section className="fixed inset-0 z-50 flex flex-col bg-wall text-white" aria-label="Walking test running">
              <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
                <h1 className="text-2xl font-bold">Walking. Helper, stay close.</h1>
                <p className="num mt-4 text-[min(30vw,220px)] font-bold leading-none" aria-live="off">{tugNow.toFixed(1)}<span className="ml-3 align-middle text-3xl font-normal">s</span></p>
              </div>
              <div className="border-t-4 border-ink bg-helper p-4">
                <p className="mb-2 text-center text-xl font-bold text-white">Helper</p>
                <button autoFocus className="btn min-h-[22svh] w-full border-4 border-white bg-sheet text-2xl text-ink hover:underline" onClick={stopTug}>Sat back down: stop</button>
              </div>
            </section>
          )}
        </>
      )}

      {step === 5 && result && <div className="mx-auto max-w-4xl"><Summary result={result} age={age} sex={sex} answers={answers} finalCount={finalCount} usedArms={usedArms} times={times} tug={tug} unsaved={unsaved} onRestart={reset} /></div>}
      </div>
    </div>
  );
}

type Row = { test: string; result: string; line: string; level: Finding["level"] };

function Summary({ result, age, sex, answers, finalCount, usedArms, times, tug, unsaved, onRestart }: { result: Result; age: string; sex: "female" | "male"; answers: Answers; finalCount: string; usedArms: boolean; times: (number | null)[]; tug: number | null; unsaved?: boolean; onRestart: () => void }) {
  const yes = KEY_QUESTIONS.filter((q) => answers[q.id]).map((q) => ({ fell: "fallen", unsteady: "unsteady", worry: "worried" }[q.id]));
  const stands = finalCount === "" ? null : usedArms ? 0 : Number(finalCount);
  let held = 0; while (held < 4 && times[held] !== null && (times[held] as number) >= 10) held++;
  const rows: Row[] = [
    { test: "Three key questions", result: yes.length ? `Yes to ${yes.length} of 3 (${yes.join(", ")})` : "No to all 3", line: "Any yes", level: yes.length ? "flag" : "ok" },
    {
      test: "30-second chair stand", result: stands === null ? "Not done" : `${stands} ${stands === 1 ? "stand" : "stands"}${usedArms ? " (arms needed, scored 0)" : ""}`,
      line: result.chairCutoff === null ? "No CDC line for this age" : `Under ${result.chairCutoff} for ${sex === "male" ? "men" : "women"} this age`,
      level: result.chairBelow === null ? (usedArms ? "flag" : "info") : result.chairBelow ? "flag" : "ok",
    },
    {
      test: "4-stage balance", result: times.every((t) => t === null) ? "Not done" : `Held ${held} of 4${held < 4 && times[held] !== null ? `; position ${held + 1}: ${(times[held] as number).toFixed(1)} s` : ""}`,
      line: "Tandem stand (position 3) under 10 s", level: result.tandemFail === null ? "info" : result.tandemFail ? "flag" : "ok",
    },
    { test: "Timed Up and Go", result: tug === null ? "Not done (optional)" : `${tug.toFixed(1)} s`, line: `${TUG_LINE} s or more`, level: result.tugSlow === null ? "info" : result.tugSlow ? "flag" : "ok" },
  ];
  const nd = recheckDate(new Date());
  const downloadReminder = () => {
    const blob = new Blob([recheckIcs(nd, `${window.location.origin}${BASE_PATH}/check/`, new Date())], { type: "text/calendar" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "steadyhome-repeat-check.ics"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const next = nd.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
  const steps = nextSteps({ answers, chairBelow: result.chairBelow, tandemFail: result.tandemFail, beforeTandem: result.tandemFail === true && times[2] === null, usedArms, tugSlow: result.tugSlow, flags: result.flags });
  const mark = (l: Finding["level"]) => (l === "flag" ? <span className="font-bold text-flag">Talk about it</span> : l === "ok" ? <span className="font-bold text-held">Fine</span> : <span className="text-muted">No score</span>);
  return (
    <section className="space-y-8">
      <div className="sheet p-4 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink pb-3">
          <p className="text-lg font-bold">SteadyHome fall-risk check</p>
          <p>{new Date().toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })} · age {age}, {sex}</p>
        </div>
        <h1 className="mt-4 text-3xl font-bold sm:text-4xl">{result.flags === 0 ? "No warning signs today" : `${result.flags} result${result.flags > 1 ? "s" : ""} to talk about with your doctor`}</h1>
        <p className="mt-3 text-lg">{result.summary}</p>
        {/* Phones: one block per test, so the verdict is never off-screen. */}
        <ul className="mt-6 border-t-2 border-ink sm:hidden print:hidden">
          {rows.map((r) => (
            <li key={r.test} className={`border-b-2 border-rule p-3 ${r.level === "flag" ? "bg-flag-soft print-plain" : ""}`}>
              <p className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="font-bold">{r.test}</span>{mark(r.level)}</p>
              <p className="mt-1">{r.result}</p>
              <p className="mt-1 text-[16px] text-muted">CDC line for higher risk: {r.line}</p>
            </li>
          ))}
        </ul>
        <div className="mt-6 hidden overflow-x-auto sm:block print:block" tabIndex={0} role="region" aria-label="Results table">
          <table className="w-full min-w-[560px] text-left">
            <caption className="sr-only">Results of each test against the CDC line</caption>
            <thead><tr className="border-b-2 border-ink"><th className="py-2 pr-3">Test</th><th className="py-2 pr-3">Result</th><th className="py-2 pr-3">CDC line for higher risk</th><th className="py-2">Meaning</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.test} className={`border-b-2 border-rule align-top ${r.level === "flag" ? "bg-flag-soft print-plain" : ""}`}>
                  <th scope="row" className="py-3 pr-3 font-bold">{r.test}</th><td className="py-3 pr-3">{r.result}</td><td className="py-3 pr-3">{r.line}</td><td className="whitespace-nowrap py-3">{mark(r.level)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Glance stands={stands} cutoff={chairCutoff(Number(age), sex as Sex)} times={times} />
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="border-b-2 border-ink pb-2 text-xl font-bold">{result.flags ? "Ask your doctor" : "For your next check-up"}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              {steps.filter((s) => s.for === "doctor").map((s) => <li key={s.text}>{s.text}</li>)}
              {!steps.some((s) => s.for === "doctor") && <li>Nothing to raise from today&apos;s check. Mention it if anything changes, such as a fall or feeling unsteady.</li>}
            </ul>
          </div>
          <div>
            <h2 className="border-b-2 border-ink pb-2 text-xl font-bold">At home</h2>
            <ul className="mt-3 list-disc space-y-2 pl-6">{steps.filter((s) => s.for === "home").map((s) => <li key={s.text}>{s.text}{/^Repeat the check/.test(s.text) && <> Next check: around <strong>{next}</strong>. <button type="button" className="font-semibold underline underline-offset-4 hover:decoration-2 print:hidden" onClick={downloadReminder}>Add it to my calendar</button></>}</li>)}</ul>
          </div>
        </div>
        <p className="mt-6 text-[16px] text-muted">A screening aid based on the CDC STEADI materials, not a diagnosis. Scores come from the helper&apos;s count and the timer.</p>
      </div>
      {unsaved && <p className="no-print helper font-bold" role="status">This browser didn&apos;t let the page save the check, so My progress won&apos;t show it. Print the summary to keep it.</p>}
      <div className="no-print flex flex-wrap gap-3">
        <button className="btn btn-primary text-lg" onClick={() => window.print()}>Print for my doctor</button>
        <Link className="btn btn-plain" href="/plan">Plan a week of activity</Link>
        <Link className="btn btn-plain" href="/history">See my progress</Link>
        <button className="btn btn-plain" onClick={onRestart}>Start again</button>
      </div>
    </section>
  );
}

/** The two tests at a glance: chair stands against the CDC below-average line, and seconds held in each balance position. */
function Glance({ stands, cutoff, times }: { stands: number | null; cutoff: number | null; times: (number | null)[] }) {
  const max = Math.max(20, (cutoff ?? 0) + 6, stands ?? 0);
  return (
    <div className="no-print mt-8 grid gap-6 sm:grid-cols-2" aria-hidden="true">
      <div>
        <p className="font-bold">Chair stands in 30 seconds</p>
        <p className="mt-1 text-[16px]">{stands === null ? <span className="text-2xl font-bold">Not done</span> : <span className="num text-2xl font-bold">{stands}</span>}{stands !== null && cutoff !== null && <span className="text-muted"> stands; the CDC line is <span className="num">{cutoff}</span></span>}</p>
        <svg viewBox="0 0 300 30" className="mt-1 block h-auto w-full">
          <rect x="0" y="8" width="300" height="20" fill="#e9eef4" />
          {stands !== null && <rect x="0" y="8" width={Math.max(4, (stands / max) * 300)} height="20" fill={cutoff !== null && stands < cutoff ? "#9b1c1c" : "#0e4a50"} />}
          {cutoff !== null && <rect x={(cutoff / max) * 300 - 1.5} y="2" width="3" height="28" fill="#15171a" />}
        </svg>
      </div>
      <div>
        <p className="font-bold">Balance: seconds held (goal 10)</p>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {BALANCE_STAGES.map((b, i) => {
            const t = times[i];
            const h = t === null ? 0 : Math.min(1, t / 10);
            return (
              <div key={b.n} className="text-center">
                <svg viewBox="0 0 40 48" className="mx-auto block h-20 w-16">
                  <rect x="12" y="0" width="16" height="48" fill="#e9eef4" />
                  <rect x="12" y={48 - h * 48} width="16" height={h * 48} fill={t !== null && t >= 10 ? "#1e6b3a" : "#9b1c1c"} />
                </svg>
                <p className="mt-1 text-[16px]">{t === null ? "not tried" : <><span className="num">{t}</span> s</>}</p>
                <p className="text-[14px] text-muted">Position {b.n}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
