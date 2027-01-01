/** The four balance positions as foot outlines on the floor, seen from above, with the yellow tape line the feet line up on. */
function Foot({ x, y, r = 0, solid }: { x: number; y: number; r?: number; solid?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <path d="M0 -34 C9 -34 12 -22 11 -10 C10 6 12 18 9 26 C6 32 -6 32 -9 26 C-12 18 -10 6 -11 -10 C-12 -22 -9 -34 0 -34 Z"
        fill={solid ? "#12181b" : "#ffffff"} stroke="#12181b" strokeWidth="3.5" strokeLinejoin="round" />
    </g>
  );
}
const NAMES = ["Feet side by side", "Instep of one foot touching the big toe of the other", "One foot directly in front of the other, heel to toe", "Standing on one foot"];

export function Feet({ stage, large = false }: { stage: number; large?: boolean }) {
  const layouts = [
    [<Foot key="a" x={46} y={70} />, <Foot key="b" x={74} y={70} />],
    [<Foot key="a" x={52} y={86} />, <Foot key="b" x={70} y={54} />],
    [<Foot key="a" x={60} y={104} />, <Foot key="b" x={60} y={38} />],
    [<Foot key="a" x={60} y={70} solid />],
  ];
  return (
    <svg viewBox="0 0 120 140" width="120" height="140" role="img" aria-label={NAMES[stage]} className={`shrink-0 border-2 border-ink bg-desk ${large ? "h-56 w-auto" : ""}`}>
      <rect x="57" y="0" width="6" height="140" fill="#f2c230" />
      {layouts[stage]}
    </svg>
  );
}
