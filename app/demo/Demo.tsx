"use client";
import { apiFetch, BASE_PATH } from "@/lib/api-client";
import { useEffect, useMemo, useRef, useState } from "react";
import { TransitionDetector } from "@/lib/detector";
import { ACT_NAMES, isTransition, labelAt, poseFor } from "@/lib/replay";
import { Volunteer } from "@/components/Figure";

type Rec = { source: string; fs: number; mg: number[][]; labels: { act: number; start: number; end: number }[] };
const ACT: Record<number, { name: string; color: string }> = {
  4: { name: "Sitting", color: "#e3f1e9" }, 5: { name: "Standing", color: "#eef2f6" },
  7: { name: "Stand-to-sit", color: "#fbe7a1" }, 8: { name: "Sit-to-stand", color: "#fbe7a1" },
};

export default function Demo() {
  const [rec, setRec] = useState<Rec | null>(null);
  const [pos, setPos] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [events, setEvents] = useState<number[]>([]);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(4);
  const [server, setServer] = useState<string | null>(null);
  const lastPose = useRef<"sit" | "stand">("stand");
  const det = useRef<TransitionDetector | null>(null);
  const raf = useRef(0);
  // Draw at the real on-screen width so chart text stays at 14 px and the whole recording is in view on phones.
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(1000);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const on = () => setW(Math.max(280, Math.round(el.clientWidth)));
    on();
    const ro = new ResizeObserver(on);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rec]);

  useEffect(() => { fetch(`${BASE_PATH}/data/hapt-user16.json`).then((r) => r.json()).then(setRec); }, []);
  // The whole recording, analyzed once on load, is drawn faintly so the chart shows the result before anyone presses play.
  const full = useMemo(() => {
    if (!rec) return null;
    const d = new TransitionDetector(rec.fs);
    const sc: number[] = [], ev: number[] = [];
    rec.mg.forEach(([a, b, c], p) => { const e = d.push(a / 1000, b / 1000, c / 1000); if (p % 5 === 0) sc.push(d.lastScore); if (e !== null) ev.push(e); });
    return { sc, ev };
  }, [rec]);
  const reset = () => { cancelAnimationFrame(raf.current); setPlaying(false); setPos(0); setScores([]); setEvents([]); det.current = null; };

  useEffect(() => {
    if (!playing || !rec) return;
    let last = performance.now();
    let p = pos; const sc = [...scores]; const ev = [...events];
    if (!det.current) det.current = new TransitionDetector(rec.fs);
    const loop = (now: number) => {
      const n = Math.floor(((now - last) / 1000) * rec.fs * speed);
      if (n > 0) {
        last = now;
        for (let k = 0; k < n && p < rec.mg.length; k++, p++) {
          const [x, y, z] = rec.mg[p];
          const e = det.current!.push(x / 1000, y / 1000, z / 1000);
          if (p % 5 === 0) sc.push(det.current!.lastScore);
          if (e !== null) ev.push(e);
        }
        setPos(p); setScores([...sc]); setEvents([...ev]);
      }
      if (p >= rec.mg.length) { setPlaying(false); return; }
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps

  const checkServer = async () => {
    if (!rec) return;
    const r = await apiFetch("/api/analyze", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ fs: rec.fs, rows: rec.mg.map((r) => r.map((v) => v / 1000)) }) });
    const j = await r.json();
    setServer(r.ok ? `The full analysis found ${j.transitions} transitions at ${j.events.map((e: number) => (e / rec.fs).toFixed(1) + " s").join(" and ")} in ${j.seconds.toFixed(0)} seconds of data.` : j.error);
  };

  if (!rec) return <div className="mx-auto max-w-5xl px-4 py-16 text-muted">Loading the recording…</div>;
  const N = rec.mg.length, H = 260, L = 40, T = 16, B = 46, ymax = 6;
  const x = (i: number) => L + (i / N) * (W - L - 10);
  const y = (v: number) => T + (1 - Math.min(v, ymax) / ymax) * (H - T - B);
  const trans = rec.labels.filter((l) => l.act === 7 || l.act === 8);
  return (
    <div className="px-4 py-6 sm:px-8">
      <h1 className="text-3xl font-bold">See the sensor at work</h1>
      <p className="mt-2 max-w-3xl text-muted">A real recording from a public research dataset: a volunteer with a phone on the waist stands, sits down, sits, then stands up again. This volunteer was held out when the detector was tuned. Press play to run SteadyHome&apos;s detector on it, sample by sample, exactly as it runs on a phone.</p>
      <div className="sheet sensor mt-6 p-4 sm:p-6">
        <div className="no-print mb-3 flex flex-wrap items-center gap-3">
          <button className="btn btn-primary" onClick={() => (pos >= N ? (reset(), setTimeout(() => setPlaying(true), 50)) : setPlaying(!playing))}>{playing ? "Pause" : pos >= N ? "Replay" : pos > 0 ? "Resume" : "Play"}</button>
          <button className="btn btn-plain" onClick={reset}>Reset</button>
          <label className="flex items-center gap-2 text-[16px]">Speed
            <select className="field mt-0 w-auto" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}><option value={1}>1×</option><option value={4}>4×</option><option value={10}>10×</option></select>
          </label>
          <span className="text-[16px] text-muted"><span className="num">{(pos / rec.fs).toFixed(1)}</span> s of <span className="num">{(N / rec.fs).toFixed(0)}</span> s</span>
        </div>
        {(() => {
          const here = labelAt(rec.labels, Math.min(pos, N - 1));
          const pose = poseFor(here, lastPose.current); lastPose.current = pose;
          const moving = isTransition(here);
          return (
            <div className="mb-4 flex flex-wrap items-end gap-x-8 gap-y-4">
              <div className="flex items-end gap-4">
              <Volunteer pose={pose} moving={moving} />
              <p className="pb-2 text-[18px] sm:text-[21px]">
                <span className="block text-[16px] text-muted">At <span className="num">{(pos / rec.fs).toFixed(1)}</span> s the dataset says</span>
                <strong className={`whitespace-nowrap ${moving ? "tape-mark" : ""}`}>{here ? ACT_NAMES[here.act] ?? "Moving" : "Between labels"}</strong>
                {moving && <span className="block text-[16px]">a real {here!.act === 8 ? "stand" : "sit"}: the phone should count it</span>}
              </p>
              </div>
              <table className="w-full text-left md:ml-auto md:w-[22rem] md:self-center">
                <caption className="sr-only">Detector tally</caption>
                <tbody>
                  <tr className="border-b-2 border-rule"><th scope="row" className="py-2 pr-4 font-normal">Transitions in the labels</th><td className="num py-2 text-right text-2xl font-bold">{trans.length}</td></tr>
                  <tr className="border-b-2 border-rule"><th scope="row" className="py-2 pr-4 font-normal">Detected so far in the playback</th><td className="num py-2 text-right text-2xl font-bold text-act">{events.length}</td></tr>
                  <tr className="border-b-2 border-rule"><th scope="row" className="py-2 pr-4 font-normal">False alarms so far in the playback</th><td className="num py-2 text-right text-2xl font-bold">{events.filter((e) => !trans.some((t) => e >= t.start - rec.fs && e <= t.end + rec.fs)).length}</td></tr>
                </tbody>
              </table>
            </div>
          );
        })()}
        <div ref={box}><svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block max-w-none" role="img" aria-label="Detector score over time with labelled activities and detected transitions">
          {rec.labels.map((l, i) => (
            <g key={i}><rect x={x(l.start)} y={T} width={x(l.end) - x(l.start)} height={H - T - B} fill={ACT[l.act]?.color ?? "#fff"} />
              {(W >= 600 || (l.act !== 7 && l.act !== 8)) && <text x={(x(l.start) + x(l.end)) / 2} y={H - B + 16} textAnchor="middle" fontSize="14" fill="#454b54">{ACT[l.act]?.name}</text>}</g>
          ))}
          <line x1={L} x2={W - 10} y1={y(2)} y2={y(2)} stroke="#a84300" strokeDasharray="5 4" />
          <text x={W - 14} y={y(2) - 5} textAnchor="end" fontSize="14" fill="#454b54">trigger level</text>
          {[0, 2, 4, 6].map((v) => <text key={v} x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="14" fill="#454b54">{v}</text>)}
          {full && <path d={full.sc.map((v, i) => `${i ? "L" : "M"}${x(i * 5).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} fill="none" stroke="#9aa6b8" strokeWidth={1.5} strokeDasharray="3 3" />}
          {full && pos === 0 && full.ev.map((e) => <circle key={`f${e}`} cx={x(e)} cy={y(Math.min(5.6, full.sc[Math.floor(e / 5)] ?? 3))} r={7} fill="#fff" stroke="#0e4a50" strokeWidth={2.5} />)}
          <path d={scores.map((v, i) => `${i ? "L" : "M"}${x(i * 5).toFixed(1)},${y(v).toFixed(1)}`).join(" ")} fill="none" stroke="#0e4a50" strokeWidth={2} />
          {pos > 0 && <line x1={x(pos)} x2={x(pos)} y1={T} y2={H - B} stroke="#12181b" strokeWidth={2} />}
          {events.map((e) => <g key={e}><circle cx={x(e)} cy={y(Math.min(5.6, scores[Math.floor(e / 5)] ?? 3))} r={8} fill="#0e4a50" stroke="#fff" strokeWidth={2} /></g>)}
        </svg></div>
        <ul className="mt-3 grid gap-x-6 gap-y-2 text-[16px] sm:grid-cols-2" aria-label="How to read the chart">
          <li className="flex items-start gap-3"><svg width="28" height="20" aria-hidden="true" className="mt-1 shrink-0"><rect width="28" height="20" fill="#fbe7a1" /></svg><span>Yellow band: the dataset&apos;s own label for a real stand or sit (other shaded bands: standing, sitting)</span></li>
          <li className="flex items-start gap-3"><svg width="28" height="20" aria-hidden="true" className="mt-1 shrink-0"><line x1="0" x2="28" y1="10" y2="10" stroke="#9aa6b8" strokeWidth="2" strokeDasharray="3 3" /></svg><span>Dashed gray line: the detector&apos;s score over the whole recording; press play to trace it live in dark teal</span></li>
          <li className="flex items-start gap-3"><svg width="28" height="20" aria-hidden="true" className="mt-1 shrink-0"><circle cx="14" cy="10" r="7" fill="#fff" stroke="#0e4a50" strokeWidth="2.5" /></svg><span>Open circle: where the detector fires over the whole recording</span></li>
          <li className="flex items-start gap-3"><svg width="28" height="20" aria-hidden="true" className="mt-1 shrink-0"><circle cx="14" cy="10" r="8" fill="#0e4a50" /></svg><span>Filled dark teal dot: a detection as the playback reaches it; the black upright line is the playhead</span></li>
        </ul>        {full && <p className="mt-3 text-[18px]"><strong>Result:</strong> the detector found {full.ev.filter((e) => trans.some((t) => e >= t.start - rec.fs && e <= t.end + rec.fs)).length} of the {trans.length} real transitions, with {full.ev.filter((e) => !trans.some((t) => e >= t.start - rec.fs && e <= t.end + rec.fs)).length} false alarms, in a volunteer it was never tuned on. During a real check, the helper&apos;s count still goes on the sheet; the phone is a second opinion.</p>}
        <div className="no-print mt-4 flex flex-wrap items-center gap-3"><button className="btn btn-plain" onClick={checkServer}>Analyze the whole recording at once</button><p className="text-[15px]" role="status">{server}</p></div>
        <p className="mt-3 text-[15px] text-muted">{rec.source}. Reyes-Ortiz J, Anguita D, Oneto L, Parra X (2015), Smartphone-Based Recognition of Human Activities and Postural Transitions, UCI Machine Learning Repository, doi:10.24432/C54G7M.</p>
      </div>
    </div>
  );
}
