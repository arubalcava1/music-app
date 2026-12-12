import { TONE_COLORS } from "@/lib/ui/tones";
import type { ToneRole } from "@/lib/theory/notes";
import type { Voicing } from "@/lib/guitar/voicings";

type Props = {
  voicing: Voicing;
  openMidi: number[];
  roleOf: (chroma: number) => ToneRole;
  nameOf: (chroma: number) => string;
  title: string;
  size?: "md" | "sm";
  capo?: number;
};

/** Classic vertical chord box: strings left (6th) → right (1st), frets top → bottom. */
export function ChordDiagram({ voicing, openMidi, roleOf, nameOf, title, size = "md", capo = 0 }: Props) {
  const { fingers, barre: absBarre } = voicing;
  // Draw relative to the capo: the capo is the new nut, capo-fret notes are "open".
  const frets = voicing.frets.map((f) => (f < 0 ? -1 : f - capo));
  const barre = absBarre ? { ...absBarre, fret: absBarre.fret - capo } : null;
  const sm = size === "sm";
  const gapX = sm ? 18 : 34;
  const gapY = sm ? 22 : 42;
  const padL = sm ? 16 : 30;
  const padT = sm ? 18 : 30;
  const rows = 5;
  const W = padL + gapX * 5 + (sm ? 10 : 20);
  const H = padT + gapY * rows + (sm ? 6 : 34);
  const fretted = frets.filter((f) => f > 0);
  const max = fretted.length ? Math.max(...fretted) : 0;
  const base = max <= 4 ? 1 : Math.min(...fretted);
  const x = (s: number) => padL + s * gapX;
  const y = (f: number) => padT + (f - base + 0.5) * gapY;
  const r = sm ? 7 : 13;
  const tab = frets.map((f) => (f < 0 ? "x" : f)).join("-");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`${title}: ${tab}`} className="overflow-visible">
      {/* nut or position marker */}
      {base === 1 ? (
        <rect x={padL - 1} y={padT - (sm ? 3 : 5)} width={gapX * 5 + 2} height={sm ? 4 : 7} rx={1} className={capo ? "fill-ink-2" : "fill-ink"} />
      ) : (
        <text x={padL - (sm ? 6 : 12)} y={y(base) + 4} textAnchor="end" className="fill-muted font-mono" fontSize={sm ? 8 : 12}>
          {base}fr
        </text>
      )}
      {capo > 0 && !sm && (
        <text x={padL + gapX * 5 + 8} y={padT + 2} className="fill-muted font-mono" fontSize={10}>
          capo {capo}
        </text>
      )}
      {Array.from({ length: rows + 1 }, (_, j) => (
        <line key={`h${j}`} x1={padL} x2={padL + gapX * 5} y1={padT + j * gapY} y2={padT + j * gapY} className="stroke-ink" strokeWidth={1.4} />
      ))}
      {Array.from({ length: 6 }, (_, s) => (
        <line key={`v${s}`} x1={x(s)} x2={x(s)} y1={padT} y2={padT + rows * gapY} className="stroke-ink" strokeWidth={1.4} />
      ))}
      {/* open / muted markers */}
      {frets.map((f, s) =>
        f <= 0 ? (
          <text key={`m${s}`} x={x(s)} y={padT - (sm ? 6 : 12)} textAnchor="middle" fontSize={sm ? 9 : 14} className="fill-ink-2">
            {f < 0 ? "×" : "○"}
          </text>
        ) : null,
      )}
      {barre && (
        <rect
          x={x(barre.from) - r}
          y={y(barre.fret) - r}
          width={x(barre.to) - x(barre.from) + r * 2}
          height={r * 2}
          rx={r}
          className="fill-ink"
        />
      )}
      {frets.map((f, s) => {
        if (f <= 0) return null;
        const c = (openMidi[s] + f + capo) % 12;
        const col = TONE_COLORS[roleOf(c)];
        return (
          <g key={`d${s}`}>
            <circle cx={x(s)} cy={y(f)} r={r} className="stroke-paper-3" style={{ fill: col.bg }} strokeWidth={2} />
            {!sm && (
              <text x={x(s)} y={y(f) + 4.5} textAnchor="middle" fontSize={13} fontWeight={600} style={{ fill: col.fg }}>
                {fingers[s] || ""}
              </text>
            )}
          </g>
        );
      })}
      {!sm &&
        frets.map((f, s) =>
          f >= 0 ? (
            <text key={`n${s}`} x={x(s)} y={padT + rows * gapY + 22} textAnchor="middle" fontSize={12} fontWeight={500} className="fill-ink-2">
              {nameOf((openMidi[s] + f + capo) % 12)}
            </text>
          ) : null,
        )}
    </svg>
  );
}
