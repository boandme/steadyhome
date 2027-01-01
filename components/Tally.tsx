import { rowsOfTen, type Mark } from "@/lib/accuracy";

export type TallyMark = Mark | "exact" | "one" | "more";
const W = 20, H = 30, G = 6;

function Glyph({ m, x, y }: { m: TallyMark; x: number; y: number }) {
  switch (m) {
    case "found": case "real": case "exact":
      return <rect x={x} y={y} width={W} height={H} rx={3} fill="var(--color-wall)" />;
    case "one":
      return <g><rect x={x + 1} y={y + 1} width={W - 2} height={H - 2} rx={3} fill="#fff" stroke="var(--color-wall)" strokeWidth={2} /><rect x={x} y={y + H / 2} width={W} height={H / 2} rx={3} fill="var(--color-wall)" /></g>;
    case "missed": case "more":
      return <rect x={x + 1} y={y + 1} width={W - 2} height={H - 2} rx={3} fill="#fff" stroke="var(--color-ink)" strokeWidth={2} strokeDasharray="4 3" />;
    case "false":
      return <g stroke="var(--color-flag)" strokeWidth={2.5} fill="#fff"><rect x={x + 1.25} y={y + 1.25} width={W - 2.5} height={H - 2.5} rx={3} /><path d={`M${x + 5} ${y + 8}L${x + W - 5} ${y + H - 8}M${x + W - 5} ${y + 8}L${x + 5} ${y + H - 8}`} /></g>;
  }
}

/** A tally of marks in rows of ten; the picture is described in words by `label` and the legend under it. */
export function Tally({ marks, title, label, legend }: { marks: TallyMark[]; title: string; label: string; legend: { m: TallyMark; text: string }[] }) {
  const rows = rowsOfTen(marks);
  const w = 10 * (W + G) - G, h = rows.length * (H + G) - G;
  return (
    <figure className="m-0">
      <figcaption className="mb-2 font-bold">{title}</figcaption>
      <svg viewBox={`-2 -2 ${w + 4} ${h + 4}`} width={w + 4} className="block h-auto max-w-full" role="img" aria-label={label}>
        {rows.map((r, i) => r.map((m, j) => <Glyph key={`${i}-${j}`} m={m} x={j * (W + G)} y={i * (H + G)} />))}
      </svg>
      <ul className="mt-3 space-y-1 text-[17px]" aria-hidden="true">
        {legend.map((l) => (
          <li key={l.text} className="flex items-center gap-2"><svg width={16} height={24} viewBox={`-1 -1 ${W + 2} ${H + 2}`} className="shrink-0"><Glyph m={l.m} x={0} y={0} /></svg>{l.text}</li>
        ))}
      </ul>
    </figure>
  );
}
