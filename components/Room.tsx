"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/api-client";
import { STATIONS, lastCheckDone, type StationId } from "@/lib/stations";

/*
  The house is the menu: a side view of a room at home, drawn flat, one colour per job.
  Wall #0e4a50 (deep teal), floor #efe9dc (pale), floor tape #f2c230 (yellow: lines on the floor, the current step),
  helper #c2551c (warm, only for the helper). Every object that is a station is a link with its own name.
*/
const LABELS: Record<StationId, string> = {"sensor": "Phone", "accuracy": "Accuracy", "balance": "Balance", "fridge": "Fridge", "progress": "Calendar", "chair": "Chair", "walk": "Hallway", "questions": "Door note", "checklist": "List"};
const WALL = "#0e4a50", WALL_DARK = "#0a3a3f", FLOOR = "#efe9dc", TAPE = "#f2c230", INK = "#12181b", HELPER = "#c2551c", WOOD = "#8a5a35", PAPER = "#ffffff";

function Tick({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <circle r="26" fill={PAPER} stroke={INK} strokeWidth="4" />
      <path d="M-12 1 L-3 10 L13 -9" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** A station's name, set on a yellow tape label so it reads on the teal wall and the pale floor alike. */
function Label({ x, y, text, anchor = "middle", big = false }: { x: number; y: number; text: string; anchor?: "start" | "middle" | "end"; done?: boolean; big?: boolean }) {
  const fs = big ? 46 : 32;
  const w = text.length * fs * 0.6 + 36;
  const x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  return (
    <g aria-hidden="true">
      <rect x={x0} y={y - fs - 2} width={w} height={fs * 1.5} fill={TAPE} stroke={INK} strokeWidth="3" />
      <text x={x0 + w / 2} y={y} textAnchor="middle" fontSize={fs} fontWeight="700" fill={INK} style={{ fontFamily: "var(--font-sans)" }}>{text}</text>
    </g>
  );
}

/** half: on a phone the room is drawn in two halves, one above the other, so objects and labels stay large. */
export function Room({ current, compact = false, half, className = "", style }: { current?: StationId; compact?: boolean; half?: "left" | "right"; className?: string; style?: React.CSSProperties }) {
  const L = (p: React.ComponentProps<typeof Label>) => <Label {...p} big={!!half} />;
  const [done, setDone] = useState<Partial<Record<StationId, boolean>>>({});
  useEffect(() => {
    try { setDone(lastCheckDone(JSON.parse(localStorage.getItem("steadyhome.v1") ?? "[]"))); } catch { /* nothing saved */ }
  }, []);
  const href = (id: StationId) => STATIONS.find((s) => s.id === id)!.href;
  const name = (id: StationId) => STATIONS.find((s) => s.id === id)!;
  const station = (id: StationId, children: React.ReactNode) => {
    const s = name(id);
    return (
      <Link href={href(id)} className="station" aria-label={`${LABELS[id]}. ${s.object}: ${s.name}${done[id] ? ", done in your last check" : ""}`} aria-current={current === id ? "location" : undefined}>
        {children}
      </Link>
    );
  };
  void BASE_PATH;
  return (
    <svg viewBox={half === "left" ? "0 0 900 900" : half === "right" ? "900 0 700 900" : "0 0 1600 900"} className={`block select-none ${half ? "overflow-hidden" : "overflow-visible"} ${className}`} style={style} role="group"
      aria-label={half === "right" ? "The other side of the room." : "The room. Each object is a part of the check: choose one to go there."}>
      {/* wall, skirting and floor */}
      <rect x="-3000" y="0" width="7600" height="660" fill={WALL} />
      <rect x="-3000" y="640" width="7600" height="20" fill={WALL_DARK} />
      <rect x="-3000" y="660" width="7600" height="240" fill={FLOOR} />

      {/* kitchen counter with the phone on it: the sensor */}
      {station("sensor", <g>
        <rect x="40" y="440" width="380" height="200" fill="#d9d2c3" stroke={INK} strokeWidth="4" />
        <rect x="30" y="420" width="400" height="26" fill="#f7f3ea" stroke={INK} strokeWidth="4" />
        <line x1="230" y1="446" x2="230" y2="640" stroke={INK} strokeWidth="4" />
        <rect x="190" y="520" width="12" height="40" fill={INK} /><rect x="258" y="520" width="12" height="40" fill={INK} />
        <rect x="300" y="372" width="30" height="50" rx="5" fill={INK} /><rect x="305" y="378" width="20" height="36" fill="#7fb7bd" />
        <L x={315} y={350} text="Phone" />
      </g>)}

      {/* framed chart above the counter: accuracy */}
      {station("accuracy", <g>
        <rect x="80" y="120" width="230" height="170" fill={PAPER} stroke={INK} strokeWidth="6" />
        <polyline points="100,260 140,232 180,240 220,190 260,170 290,150" fill="none" stroke={WALL} strokeWidth="6" />
        <line x1="100" y1="268" x2="292" y2="268" stroke={INK} strokeWidth="3" />
        <L x={195} y={96} text="Accuracy" />
      </g>)}

      {/* the counter edge to hold on to, footprints on the floor in front: balance */}
      {station("balance", <g>
        <rect x="40" y="664" width="390" height="120" fill="transparent" />
        <ellipse cx="170" cy="720" rx="40" ry="12" fill={INK} />
        <ellipse cx="270" cy="720" rx="40" ry="12" fill={INK} />
        <rect x="110" y="748" width="230" height="10" fill={TAPE} />
        <L x={230} y={812} text="Balance" done={done.balance} />
        {done.balance && <Tick x={376} y={700} />}
      </g>)}

      {/* the fridge, with this week's plan on its door: summary and plan */}
      {station("fridge", <g>
        <rect x="450" y="150" width="200" height="490" rx="10" fill="#e6e9e8" stroke={INK} strokeWidth="4" />
        <line x1="450" y1="330" x2="650" y2="330" stroke={INK} strokeWidth="4" />
        <rect x="462" y="210" width="10" height="90" fill={INK} /><rect x="462" y="360" width="10" height="120" fill={INK} />
        <rect x="500" y="370" width="120" height="150" fill={PAPER} stroke={INK} strokeWidth="3" transform="rotate(-3 560 445)" />
        {[398, 424, 450, 476].map((y) => <line key={y} x1="516" x2="604" y1={y} y2={y - 4} stroke={INK} strokeWidth="4" />)}
        <circle cx="560" cy="372" r="8" fill={HELPER} />
        <L x={550} y={126} text="Fridge" done={done.fridge} />
        {done.fridge && <Tick x={628} y={176} />}
      </g>)}

      {/* calendar on the wall: my progress */}
      {station("progress", <g>
        <rect x="680" y="110" width="170" height="160" fill={PAPER} stroke={INK} strokeWidth="5" />
        <rect x="680" y="110" width="170" height="38" fill={HELPER} stroke={INK} strokeWidth="5" />
        {[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((c) => <rect key={`${r}${c}`} x={696 + c * 30} y={162 + r * 26} width="18" height="14" fill={r === 2 && c === 3 ? WALL : "#c9cfcf"} />))}
        <L x={765} y={86} text="Calendar" />
      </g>)}

      {/* the sturdy chair against the wall: chair stand */}
      {station("chair", <g>
        <rect x="915" y="240" width="230" height="400" fill="transparent" />
        <rect x="930" y="300" width="26" height="340" fill={WOOD} stroke={INK} strokeWidth="4" />
        <rect x="930" y="470" width="200" height="28" fill={WOOD} stroke={INK} strokeWidth="4" />
        <rect x="1100" y="498" width="22" height="142" fill={WOOD} stroke={INK} strokeWidth="4" />
        <rect x="956" y="330" width="14" height="120" fill={WOOD} stroke={INK} strokeWidth="3" />
        <L x={1030} y={276} text="Chair" done={done.chair} />
        {done.chair && <Tick x={1040} y={420} />}
      </g>)}

      {/* the helper, standing by the chair */}
      <g aria-hidden="true">
        <circle cx="1210" cy="330" r="34" fill="#f1c9a5" stroke={INK} strokeWidth="4" />
        <path d="M1172 372 h76 l10 160 h-96 z" fill={HELPER} stroke={INK} strokeWidth="4" />
        <rect x="1176" y="532" width="26" height="108" fill={INK} /><rect x="1218" y="532" width="26" height="108" fill={INK} />
        <path d="M1176 390 q-44 40 -40 96" fill="none" stroke={HELPER} strokeWidth="22" strokeLinecap="round" />
        <text x="1210" y="600" textAnchor="middle" fontSize="0">helper</text>
      </g>

      {/* the clear strip of hallway with a 10-foot tape line: walking test */}
      {station("walk", <g>
        <rect x="920" y="664" width="660" height="150" fill="transparent" />
        <rect x="960" y="742" width="560" height="16" fill={TAPE} stroke={INK} strokeWidth="2" />
        <rect x="956" y="720" width="12" height="60" fill={INK} /><rect x="1512" y="720" width="12" height="60" fill={INK} />
        <L x={1240} y={850} text="Hallway" done={done.walk} />
        {done.walk && <Tick x={1400} y={838} />}
      </g>)}

      {/* the door, with a note of the three questions: questions */}
      {station("questions", <g>
        <rect x="1340" y="170" width="220" height="470" fill="#d7b98f" stroke={INK} strokeWidth="4" />
        <rect x="1362" y="196" width="176" height="180" fill="none" stroke={INK} strokeWidth="3" />
        <circle cx="1524" cy="430" r="10" fill={INK} />
        <rect x="1386" y="230" width="128" height="120" fill={PAPER} stroke={INK} strokeWidth="3" transform="rotate(2 1450 290)" />
        <L x={1450} y={146} text="Door note" done={done.questions} />
        {done.questions && <Tick x={1540} y={200} />}
      </g>)}

      {/* clipboard by the door: the 12-question checklist */}
      {station("checklist", <g>
        <rect x="1250" y="150" width="70" height="96" fill={WOOD} stroke={INK} strokeWidth="3" />
        <rect x="1258" y="166" width="54" height="72" fill={PAPER} />
        {[182, 198, 214, 230].map((y) => <line key={y} x1="1264" x2="1306" y1={y} y2={y} stroke={INK} strokeWidth="3" />)}
        <rect x="1272" y="142" width="26" height="14" fill={INK} />
        {!compact && <L x={1285} y={half ? 70 : 118} text="List" />}
      </g>)}
      {/* words drawn in the picture, kept outside the links so each link's name is its label */}
      <g aria-hidden="true" pointerEvents="none">
        <text x="1240" y="722" textAnchor="middle" fontSize="26" fontWeight="700" fill={INK}>10 feet</text>
        <text x="1450" y="300" textAnchor="middle" fontSize="64" fontWeight="700" fill={INK} transform="rotate(2 1450 290)">3?</text>
      </g>
    </svg>
  );
}
