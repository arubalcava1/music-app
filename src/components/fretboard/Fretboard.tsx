"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playNote, warmUp } from "@/lib/audio/engine";
import { useSettings, useTuning } from "@/lib/store/settings";
import { SHARP_NAMES, pretty } from "@/lib/theory/notes";
import { TONE_COLORS, type DotTone } from "@/lib/ui/tones";

export type FretDot = {
  string: number; // 0 = low E (6th string)
  fret: number;
  label?: string;
  tone: DotTone;
  small?: boolean;
  hot?: boolean;
};

type Props = {
  dots: FretDot[];
  frets?: number;
  height?: number;
  showNumbers?: boolean;
  /** Tap a dot to hear it (default on). */
  playable?: boolean;
  /** Answer mode: every string × fret becomes a button. Dots stop catching clicks. */
  onCell?: (string: number, fret: number, midi: number) => void;
  /** Override the global tuning (e.g. a lesson in standard). */
  openMidi?: number[];
  ariaLabel: string;
  className?: string;
  /** Strum the strings visually when the neck first appears (sound needs a user gesture first). */
  introStrum?: boolean;
  /** Called once, the first time anything on this neck is plucked. */
  onFirstPluck?: () => void;
};

const GUTTER = 5; // % of width reserved left of the nut for open-string dots
const GAUGES = [3.4, 2.8, 2.3, 1.7, 1.3, 1];

export function Fretboard({ dots, frets = 15, height = 200, showNumbers = true, playable = true, onCell, openMidi, ariaLabel, className, introStrum, onFirstPluck }: Props) {
  const tuning = useTuning();
  const capo = useSettings((s) => s.capo);
  const lefty = useSettings((s) => s.leftHanded);
  const open = openMidi ?? tuning.midi;
  const [ringing, setRinging] = useState<Record<number, number>>({});
  const timers = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  // Real fret spacing: each fret is 2^(1/12) closer than the last.
  const geo = useMemo(() => {
    const span = 1 - Math.pow(2, -(frets + 0.55) / 12);
    const L = (i: number) => GUTTER + (100 - GUTTER) * (1 - Math.pow(2, -i / 12)) / span;
    const mid = (f: number) => (f === 0 ? GUTTER / 2 : (L(f - 1) + L(f)) / 2);
    const X = (p: number) => (lefty ? 100 - p : p);
    const rowTop = (s: number) => 9 + (5 - s) * 16.4;
    return { L, mid, X, rowTop };
  }, [frets, lefty]);

  const ring = useCallback((s: number) => {
    setRinging((r) => ({ ...r, [s]: (r[s] ?? 0) + 1 }));
    clearTimeout(timers.current[s]);
    timers.current[s] = setTimeout(() => setRinging((r) => ({ ...r, [s]: 0 })), 1150);
  }, []);

  const plucked = useRef(false);
  const pluck = (s: number, f: number) => {
    warmUp();
    ring(s);
    void playNote(open[s] + f);
    if (!plucked.current) {
      plucked.current = true;
      onFirstPluck?.();
    }
  };

  // A visual strum, low string to high, as the neck appears.
  useEffect(() => {
    if (!introStrum) return;
    const t = [0, 1, 2, 3, 4, 5].map((s) => setTimeout(() => ring(s), 420 + s * 55));
    return () => t.forEach(clearTimeout);
  }, [introStrum, ring]);

  // ── Whole-string plucking: click or touch anywhere on a string; drag across strings to strum.
  const pluckLayer = playable && !onCell;
  const layerRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; s: number } | null>(null);
  const [hover, setHover] = useState<{ s: number; f: number } | null>(null);

  const cellAt = (clientX: number, clientY: number) => {
    const r = layerRef.current!.getBoundingClientRect();
    let x = ((clientX - r.left) / r.width) * 100;
    const y = ((clientY - r.top) / r.height) * 100;
    if (lefty) x = 100 - x;
    let s = 0;
    let best = Infinity;
    for (let k = 0; k < 6; k++) {
      const d = Math.abs(geo.rowTop(k) - y);
      if (d < best) {
        best = d;
        s = k;
      }
    }
    let f = 0;
    if (x >= GUTTER) {
      f = frets;
      for (let i = 1; i <= frets; i++)
        if (x < geo.L(i)) {
          f = i;
          break;
        }
    }
    return { s, f: Math.max(f, capo) };
  };

  const onLayerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const c = cellAt(e.clientX, e.clientY);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, s: c.s };
    pluck(c.s, c.f);
  };
  const onLayerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const c = cellAt(e.clientX, e.clientY);
    if (e.pointerType === "mouse") setHover((h) => (h && h.s === c.s && h.f === c.f ? h : c));
    const d = drag.current;
    if (!d || d.id !== e.pointerId || c.s === d.s) return;
    // pluck every string crossed, in order, like a real strum
    const step = c.s > d.s ? 1 : -1;
    for (let k = d.s + step; ; k += step) {
      pluck(k, c.f);
      if (k === c.s) break;
    }
    d.s = c.s;
  };
  const endDrag = () => {
    drag.current = null;
  };
  const hoverHasDot = hover && dots.some((d) => d.string === hover.s && d.fret === hover.f);

  const inlays = [3, 5, 7, 9, 15, 17, 19, 21].filter((f) => f <= frets);
  const numbers = [3, 5, 7, 9, 12, 15, 17, 19, 21].filter((f) => f <= frets);

  return (
    <div className={className}>
      <div className="overflow-x-auto overflow-y-hidden overscroll-x-contain py-1.5 [scrollbar-width:thin]">
        <div role="group" aria-label={ariaLabel} className="relative min-w-[680px]" style={{ height }}>
          {/* rosewood */}
          <div
            className="absolute inset-y-0 overflow-hidden"
            style={{
              left: lefty ? 0 : `${GUTTER}%`,
              right: lefty ? `${GUTTER}%` : 0,
              borderRadius: lefty ? "10px 6px 6px 10px" : "6px 10px 10px 6px",
              background: "var(--fb-wood)",
              boxShadow: "var(--fb-shadow)",
              // cream binding along the edges (dark theme only; transparent in light)
              borderTop: "3px solid var(--fb-binding)",
              borderBottom: "3px solid var(--fb-binding)",
            }}
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  "repeating-linear-gradient(179deg,rgba(255,255,255,.03) 0 1px,transparent 1px 6px),repeating-linear-gradient(181deg,rgba(0,0,0,.08) 0 2px,transparent 2px 11px)",
              }}
            />
            {/* clear coat: a soft top sheen and a slow drifting reflection (dark theme only) */}
            <div aria-hidden className="neck-sheen pointer-events-none absolute inset-0" />
            <div aria-hidden className="neck-gloss pointer-events-none absolute inset-0" />
          </div>

          {/* inlays */}
          {inlays.map((f) => (
            <Inlay key={f} left={geo.X(geo.mid(f))} top={50} />
          ))}
          {frets >= 12 && (
            <>
              <Inlay left={geo.X(geo.mid(12))} top={33.6} />
              <Inlay left={geo.X(geo.mid(12))} top={66.4} />
            </>
          )}

          {/* nut + frets */}
          {Array.from({ length: frets + 1 }, (_, i) => (
            <div
              key={i}
              className="absolute inset-y-0"
              style={{
                left: `${geo.X(geo.L(i))}%`,
                width: i === 0 ? 7 : 3,
                marginLeft: i === 0 ? (lefty ? -6 : -1) : -1.5,
                background: i === 0 ? "linear-gradient(90deg,#efe6d2,#d8cbb0)" : "linear-gradient(90deg,#8d8579,#efe9de 45%,#8d8579)",
                boxShadow: "1px 0 2px rgba(0,0,0,.35)",
              }}
            />
          ))}

          {/* capo */}
          {capo > 0 && capo <= frets && (
            <div
              aria-hidden
              className="absolute rounded-md"
              style={{
                left: `${geo.X(geo.L(capo) - 1.4)}%`,
                top: "3%",
                bottom: "3%",
                width: 12,
                marginLeft: -6,
                background: "linear-gradient(90deg,#2a2622,#4a443c,#2a2622)",
                boxShadow: "0 4px 10px rgba(0,0,0,.4)",
              }}
            />
          )}

          {/* strings */}
          {GAUGES.map((g, s) => (
            <div
              key={`${s}-${ringing[s] ?? 0}`}
              className={ringing[s] ? "string-ring absolute" : "absolute"}
              style={{
                left: lefty ? 0 : "1%",
                right: lefty ? "1%" : 0,
                top: `${geo.rowTop(s)}%`,
                height: g,
                marginTop: -g / 2,
                borderRadius: 2,
                background: s < 4 ? "repeating-linear-gradient(90deg,#d8cfbf 0 1px,#9b9284 1px 2px)" : "linear-gradient(180deg,#f6f2ea,#a59e92)",
                boxShadow: hover?.s === s ? "0 0 6px rgba(246,232,200,.55), 0 1.5px 1.5px rgba(0,0,0,.35)" : "0 1.5px 1.5px rgba(0,0,0,.35)",
                filter: hover?.s === s ? "brightness(1.25)" : undefined,
              }}
            />
          ))}

          {/* pluck layer: the whole neck is playable */}
          {pluckLayer && (
            <div
              ref={layerRef}
              aria-hidden
              className="absolute inset-0 cursor-pointer select-none"
              style={{ touchAction: "pan-x" }}
              onPointerDown={onLayerDown}
              onPointerMove={onLayerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onPointerLeave={() => setHover(null)}
            />
          )}

          {/* hover preview: where you are, and what it will sound */}
          {pluckLayer && hover && !hoverHasDot && (
            <span
              aria-hidden
              className="pointer-events-none absolute flex h-[22px] min-w-[22px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-bone/60 bg-bone/20 px-1 text-[10px] font-semibold leading-none text-bone backdrop-blur-[1px]"
              style={{ left: `${geo.X(geo.mid(hover.f))}%`, top: `${geo.rowTop(hover.s)}%` }}
            >
              {pretty(SHARP_NAMES[(open[hover.s] + hover.f) % 12])}
            </span>
          )}

          {/* answer cells */}
          {onCell &&
            Array.from({ length: 6 }, (_, s) =>
              Array.from({ length: frets + 1 }, (_, f) => {
                if (f < capo && f !== 0) return null;
                const fret = f === 0 ? capo : f;
                if (f === 0 && capo > 0) return null;
                const left = f === 0 ? 0 : geo.L(f - 1);
                const right = f === 0 ? GUTTER : geo.L(f);
                const x1 = geo.X(left);
                const x2 = geo.X(right);
                return (
                  <button
                    key={`${s}-${f}`}
                    type="button"
                    aria-label={`${SHARP_NAMES[(open[s] + fret) % 12]}, string ${6 - s}, fret ${fret}`}
                    onClick={() => {
                      ring(s);
                      onCell(s, fret, open[s] + fret);
                    }}
                    className="absolute rounded-md transition-colors hover:bg-white/10"
                    style={{
                      left: `${Math.min(x1, x2)}%`,
                      width: `${Math.abs(x2 - x1)}%`,
                      top: `${geo.rowTop(s) - 8.2}%`,
                      height: "16.4%",
                    }}
                  />
                );
              }),
            )}

          {/* dots */}
          {dots.map((d) => {
            const c = TONE_COLORS[d.tone];
            const size = d.small || d.tone === "ghost" ? 18 : 27;
            const style: React.CSSProperties = {
              left: `${geo.X(geo.mid(d.fret))}%`,
              top: `${geo.rowTop(d.string)}%`,
              width: size,
              height: size,
              background: c.bg,
              color: c.fg,
              border: d.tone === "mute" ? 0 : c.ring ? `1px solid ${c.ring}` : "1.5px solid rgba(28,26,23,.25)",
              boxShadow: d.hot
                ? "0 0 0 4px rgba(217,169,68,.55), 0 0 22px 6px rgba(217,169,68,.55)"
                : d.tone === "ghost" || d.tone === "mute"
                  ? "none"
                  : "0 2px 6px rgba(0,0,0,.3)",
              fontSize: size < 20 ? 9 : 11,
              transform: `translate(-50%,-50%) scale(${d.hot ? 1.12 : 1})`,
            };
            const cls =
              "absolute flex items-center justify-center rounded-full font-semibold leading-none transition-[transform,box-shadow] duration-200 ease-[var(--ease-spring)]";
            const name = d.label ?? SHARP_NAMES[(open[d.string] + d.fret) % 12];
            if (d.tone === "mute" || !playable || onCell) {
              return (
                <span key={`${d.string}-${d.fret}`} aria-hidden={!!onCell} className={`${cls} pointer-events-none`} style={style}>
                  {d.label}
                </span>
              );
            }
            return (
              <button
                key={`${d.string}-${d.fret}`}
                type="button"
                aria-label={`${name}, string ${6 - d.string}, fret ${d.fret}`}
                onClick={() => pluck(d.string, d.fret)}
                className={`${cls} cursor-pointer hover:scale-110`}
                style={style}
              >
                {d.label}
              </button>
            );
          })}
        </div>

        {showNumbers && (
          <div aria-hidden className="relative mt-2.5 h-4 min-w-[680px] font-mono text-[11px] text-muted">
            {numbers.map((n) => (
              <span key={n} className="absolute -translate-x-1/2 tabular" style={{ left: `${geo.X(geo.mid(n))}%` }}>
                {n}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Inlay({ left, top }: { left: number; top: number }) {
  return (
    <div
      aria-hidden
      className="absolute rounded-full"
      style={{
        left: `${left}%`,
        top: `${top}%`,
        width: 11,
        height: 11,
        margin: "-5.5px 0 0 -5.5px",
        background: "var(--fb-inlay)",
        opacity: 0.9,
      }}
    />
  );
}
