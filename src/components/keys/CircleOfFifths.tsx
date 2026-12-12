"use client";

import { useRouter } from "next/navigation";
import { CIRCLE_MAJOR, CIRCLE_MINOR, keySlug, type KeyMode } from "@/lib/theory/keys";
import { pretty } from "@/lib/theory/notes";

/** Interactive circle of fifths. Choosing a key keeps the current progression (it transposes). */
export function CircleOfFifths({ active, size = 440 }: { active?: { tonic: string; mode: KeyMode }; size?: number }) {
  const router = useRouter();
  const c = size / 2;
  const at = (i: number, r: number) => {
    const a = ((-90 + i * 30) * Math.PI) / 180;
    // rounded: trig can differ in the last bit between server and browser, which breaks hydration
    const round = (v: number) => Math.round(v * 100) / 100;
    return { left: round(c + r * Math.cos(a)), top: round(c + r * Math.sin(a)) };
  };
  const activeIdx = active ? (active.mode === "major" ? CIRCLE_MAJOR : CIRCLE_MINOR).indexOf(active.tonic) : -1;
  const go = (tonic: string, mode: KeyMode) => {
    // keep ?p= so the progression transposes into the new key
    router.push(`/keys/${keySlug(tonic, mode)}${window.location.search}`, { scroll: false });
  };
  const k = size / 440;

  return (
    <div role="group" aria-label="Circle of fifths" className="relative shrink-0" style={{ width: size, height: size, maxWidth: "100%" }}>
      <div className="absolute inset-0 glass rounded-full border border-line-2 bg-paper-3" />
      <div className="absolute rounded-full border border-dashed border-line" style={{ inset: 78 * k }} />
      <div className="absolute flex flex-col items-center justify-center gap-1.5 slab rounded-full bg-slab text-slab-ink" style={{ inset: 140 * k }}>
        {active ? (
          <>
            <span className="font-display leading-none" style={{ fontSize: 34 * k }}>
              {pretty(active.tonic)}
              {active.mode === "minor" ? "m" : ""}
            </span>
            <span className="font-mono text-[11px] text-slab-muted">{active.mode}</span>
          </>
        ) : (
          <span className="px-4 text-center font-mono text-[11px] text-slab-muted">Pick a key</span>
        )}
      </div>
      {CIRCLE_MAJOR.map((t, i) => {
        const p = at(i, 186 * k);
        const on = active?.mode === "major" && i === activeIdx;
        const near = activeIdx >= 0 && (i === (activeIdx + 1) % 12 || i === (activeIdx + 11) % 12);
        return (
          <button
            key={t}
            type="button"
            aria-pressed={on}
            aria-label={`${pretty(t)} major`}
            onClick={() => go(t, "major")}
            className={`absolute flex items-center justify-center rounded-full border font-display transition-[transform,background] duration-200 hover:scale-110 ${
              on ? "border-root bg-root text-white" : near ? "border-third bg-tint-third text-ink" : "border-line bg-paper text-ink"
            }`}
            style={{ left: p.left, top: p.top, width: 52 * k, height: 52 * k, margin: `${-26 * k}px 0 0 ${-26 * k}px`, fontSize: 19 * k }}
          >
            {pretty(t)}
          </button>
        );
      })}
      {CIRCLE_MINOR.map((t, i) => {
        const p = at(i, 117 * k);
        const on = active?.mode === "minor" && i === activeIdx;
        return (
          <button
            key={t}
            type="button"
            aria-pressed={on}
            aria-label={`${pretty(t)} minor`}
            onClick={() => go(t, "minor")}
            className={`absolute flex items-center justify-center rounded-full text-xs font-medium transition-[transform,background] duration-200 hover:scale-110 ${
              on ? "bg-root text-white" : "text-ink-2 hover:bg-paper-2"
            }`}
            style={{ left: p.left, top: p.top, width: 40 * k, height: 40 * k, margin: `${-20 * k}px 0 0 ${-20 * k}px` }}
          >
            {pretty(t)}m
          </button>
        );
      })}
    </div>
  );
}
