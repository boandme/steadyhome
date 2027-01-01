"use client";
import { useState } from "react";

/*
  Hand-drawn flat pictures for the check cards, in the room's colours.
  The chair-stand figure moves between sitting and standing at the pace of the test (about one stand every
  2.5 seconds) and can be paused; under reduced motion it is a still picture of both positions side by side.
*/
const INK = "#12181b", WOOD = "#8a5a35", SKIN = "#f1c9a5", SHIRT = "#0e4a50", FLOOR = "#efe9dc", TAPE = "#f2c230";

function Chair({ x = 0 }: { x?: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="40" y="60" width="12" height="150" fill={WOOD} stroke={INK} strokeWidth="3" />
      <rect x="40" y="132" width="90" height="14" fill={WOOD} stroke={INK} strokeWidth="3" />
      <rect x="118" y="146" width="10" height="64" fill={WOOD} stroke={INK} strokeWidth="3" />
    </g>
  );
}
function Sitting({ x = 0 }: { x?: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <circle cx="74" cy="62" r="16" fill={SKIN} stroke={INK} strokeWidth="3" />
      <path d="M62 80 h26 l4 52 h-34 z" fill={SHIRT} stroke={INK} strokeWidth="3" />
      <path d="M60 128 h56 v12 h-56 z" fill={INK} />
      <rect x="104" y="136" width="12" height="70" fill={INK} />
      <path d="M64 92 l22 14 M88 92 l-22 14" stroke={SKIN} strokeWidth="7" strokeLinecap="round" />
    </g>
  );
}
function Standing({ x = 0 }: { x?: number }) {
  // standing up in front of the chair, where the feet were
  return (
    <g transform={`translate(${x + 40} 0)`}>
      <circle cx="84" cy="18" r="16" fill={SKIN} stroke={INK} strokeWidth="3" />
      <path d="M72 36 h26 l2 66 h-30 z" fill={SHIRT} stroke={INK} strokeWidth="3" />
      <rect x="72" y="102" width="12" height="104" fill={INK} /><rect x="88" y="102" width="12" height="104" fill={INK} />
      <path d="M74 50 l22 14 M98 50 l-22 14" stroke={SKIN} strokeWidth="7" strokeLinecap="round" />
    </g>
  );
}
function Floor({ w }: { w: number }) {
  return <><rect x="0" y="208" width={w} height="32" fill={FLOOR} /><rect x="0" y="206" width={w} height="4" fill={INK} /></>;
}

/** Sit, stand, sit: the 30-second chair stand, at its own pace, with a pause control. */
export function ChairStandFigure({ still = false }: { still?: boolean }) {
  const [paused, setPaused] = useState(false);
  if (still) return (
    <svg viewBox="0 0 370 240" className="mx-auto block h-40 w-auto max-w-full" role="img" aria-label="Sitting on the chair with arms crossed, and standing up fully with arms crossed.">
      <Floor w={370} /><Chair /><Sitting /><Chair x={180} /><Standing x={180} />
    </svg>
  );
  return (
    <figure className="m-0">
      <div className="motion-safe:block motion-reduce:hidden">
        <svg viewBox="0 0 190 240" className="mx-auto block h-56 w-auto max-w-full" role="img" aria-label="A person stands up fully from a chair with arms crossed, then sits back down, again and again.">
          <Floor w={190} />
          <Chair />
          <g className="pose-sit" style={{ animationPlayState: paused ? "paused" : "running" }}><Sitting /></g>
          <g className="pose-stand" style={{ animationPlayState: paused ? "paused" : "running" }}><Standing /></g>
        </svg>
        <p className="mt-2 text-center"><button type="button" className="btn btn-plain" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>{paused ? "Play the picture" : "Pause the picture"}</button></p>
      </div>
      <svg viewBox="0 0 370 240" className="mx-auto h-56 w-auto max-w-full motion-safe:hidden motion-reduce:block" role="img" aria-label="Two pictures: sitting on the chair with arms crossed, and standing up fully with arms crossed.">
        <Floor w={370} />
        <Chair /><Sitting />
        <Chair x={180} /><Standing x={180} />
      </svg>
    </figure>
  );
}

/** The helper at the chair, for the first card. */
export function HelperFigure() {
  return (
    <svg viewBox="0 0 260 240" className="mx-auto block h-56 w-auto" role="img" aria-label="A person sitting on a sturdy chair against a wall, with a helper standing right beside them.">
      <rect x="0" y="0" width="260" height="208" fill="#0e4a50" />
      <Floor w={260} />
      <Chair /><Sitting />
      <g>
        <circle cx="180" cy="40" r="17" fill={SKIN} stroke={INK} strokeWidth="3" />
        <path d="M164 60 h32 l6 80 h-44 z" fill="#a84300" stroke={INK} strokeWidth="3" />
        <rect x="166" y="140" width="13" height="66" fill={INK} /><rect x="184" y="140" width="13" height="66" fill={INK} />
        <path d="M166 74 q-30 20 -40 46" fill="none" stroke="#a84300" strokeWidth="12" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** The door with the three questions on a note. */
export function DoorNote() {
  return (
    <svg viewBox="0 0 200 240" className="mx-auto block h-48 w-auto" role="img" aria-label="A note on the door with three questions.">
      <rect x="0" y="0" width="200" height="208" fill="#0e4a50" />
      <Floor w={200} />
      <rect x="40" y="10" width="120" height="198" fill="#d7b98f" stroke={INK} strokeWidth="3" />
      <rect x="62" y="40" width="76" height="70" fill="#fff" stroke={INK} strokeWidth="3" />
      <text x="100" y="92" textAnchor="middle" fontSize="40" fontWeight="700" fill={INK}>3?</text>
      <circle cx="146" cy="130" r="6" fill={INK} />
    </svg>
  );
}

/** The hallway with the 10-foot tape line, for the walking test. */
export function Hallway() {
  return (
    <svg viewBox="0 0 370 240" className="mx-auto block h-48 w-auto max-w-full" role="img" aria-label="A chair at one end of a clear hallway, a tape line on the floor 10 feet long, and a mark where you turn.">
      <rect x="0" y="0" width="370" height="208" fill="#0e4a50" />
      <Floor w={370} />
      <Chair x={-20} />
      <rect x="120" y="220" width="220" height="8" fill={TAPE} stroke={INK} strokeWidth="1.5" />
      <rect x="336" y="212" width="8" height="24" fill={INK} />
      <path d="M180 170 h100 l-14 -12 M280 170 l-14 12" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="230" y="150" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff">10 feet, turn, back</text>
    </svg>
  );
}

/**
  The volunteer of the sensor replay, drawn at the playhead: sitting or standing as the dataset's own label says, with the
  phone on the waist. The floor tape turns yellow during a real transition. Nothing animates by itself: the picture only
  changes when the playback moves, so it is the same under reduced motion.
*/
export function Volunteer({ pose, moving }: { pose: "sit" | "stand"; moving: boolean }) {
  const PHONE = "#8fc3c6";
  return (
    <svg viewBox="0 0 230 240" className="block h-32 w-auto shrink-0 sm:h-48" aria-hidden="true">
      <rect x="0" y="0" width="230" height="208" fill={SHIRT} />
      <Floor w={230} />
      <rect x="0" y="210" width="230" height="10" fill={moving ? TAPE : FLOOR} />
      <Chair />
      {pose === "sit" ? (
        <g><Sitting /><rect x="84" y="112" width="10" height="18" rx="2" fill={PHONE} stroke={INK} strokeWidth="2.5" /></g>
      ) : (
        <g><Standing /><rect x="138" y="84" width="10" height="18" rx="2" fill={PHONE} stroke={INK} strokeWidth="2.5" /></g>
      )}
    </svg>
  );
}
