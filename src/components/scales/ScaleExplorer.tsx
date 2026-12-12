"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Fretboard, type FretDot } from "@/components/fretboard/Fretboard";
import { Segmented } from "@/components/Segmented";
import { PlayIcon, SectionHeading } from "@/components/ui";
import { scalePositions } from "@/lib/guitar/positions";
import { playSequence, startDrone, stopDrone, warmUp } from "@/lib/audio/engine";
import { useSettings, useTuning, type LabelMode } from "@/lib/store/settings";
import { SHARP_NAMES, ROLE_NAMES, pretty, type ToneRole } from "@/lib/theory/notes";
import { labelFor, lookupFrom } from "@/lib/ui/labels";
import { TONE_COLORS } from "@/lib/ui/tones";

type Tone = { note: string; chroma: number; degree: string; role: ToneRole; intervalName: string };

const FRETS = 17;

export function ScaleExplorer({ heading, title, rootChroma, tones }: { heading: React.ReactNode; title: string; rootChroma: number; tones: Tone[] }) {
  const tuning = useTuning();
  const capo = useSettings((s) => s.capo);
  const labels = useSettings((s) => s.labels);
  const setSettings = useSettings((s) => s.set);
  const [pos, setPos] = useState(1);
  const [hot, setHot] = useState<string | null>(null);
  const [drone, setDrone] = useState(false);
  const cancel = useRef<() => void>(() => {});

  const lookup = useMemo(() => lookupFrom(tones, (c) => SHARP_NAMES[c]), [tones]);
  const chromas = useMemo(() => tones.map((t) => t.chroma), [tones]);
  const positions = useMemo(() => scalePositions(chromas, rootChroma, tuning.midi, capo, FRETS), [chromas, rootChroma, tuning, capo]);

  useEffect(() => () => {
    cancel.current();
    stopDrone();
  }, []);
  useEffect(() => setPos((p) => Math.min(p, positions.length)), [positions.length]);

  const box = pos > 0 ? positions[pos - 1] : undefined;
  const inBox = (s: number, f: number) => !box || box.frets[s]?.includes(f);

  const dots: FretDot[] = [];
  for (let s = 0; s < 6; s++)
    for (let f = capo; f <= FRETS; f++) {
      const c = (tuning.midi[s] + f) % 12;
      const role = lookup.role(c);
      if (!role) continue;
      const inside = inBox(s, f);
      dots.push({ string: s, fret: f, label: inside ? labelFor(c, labels, lookup) : "", tone: inside ? role : "ghost", hot: hot === `${s}-${f}` });
    }

  const run = (desc: boolean) => {
    warmUp();
    cancel.current();
    const p = box ?? positions[0];
    if (!p) return;
    let seq = p.frets.flatMap((row, s) => row.map((f) => ({ s, f, m: tuning.midi[s] + f })));
    seq.sort((a, b) => a.m - b.m || a.s - b.s);
    if (desc) seq = seq.reverse();
    cancel.current = playSequence(seq.map((x) => x.m), {
      gap: 0.26,
      onStep: (i) => setHot(`${seq[i].s}-${seq[i].f}`),
      onDone: () => setHot(null),
    });
  };

  const toggleDrone = () => {
    warmUp();
    if (drone) {
      stopDrone();
      setDrone(false);
    } else {
      // root in the low register: E2..D#3
      const m = 40 + ((rootChroma - 4 + 12) % 12);
      void startDrone(m);
      setDrone(true);
    }
  };

  const roles = [...new Set(tones.map((t) => t.role))];

  return (
    <>
      <section className="flex flex-wrap items-end justify-between gap-10 pb-10 pt-12 md:pt-16">
        <div className="rise min-w-0">{heading}</div>
        <div className="flex flex-col gap-4 md:items-end">
          <div className="flex flex-wrap gap-1.5">
            {tones.map((t) => (
              <div key={t.note} className="glass w-16 rounded-xl border border-line-2 bg-paper-3 py-3 text-center" style={{ borderBottom: `4px solid ${TONE_COLORS[t.role].bg}` }} title={t.intervalName}>
                <div className="font-mono text-xs text-muted">{t.degree}</div>
                <div className="mt-2 font-display text-[26px] leading-none">{pretty(t.note)}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => run(false)} className="flex items-center gap-2 metal rounded-full bg-accent px-5 py-[13px] text-sm font-medium leading-none text-accent-ink transition-transform hover:-translate-y-0.5">
              <PlayIcon /> Play ascending
            </button>
            <button type="button" onClick={() => run(true)} className="rounded-full border border-ink px-[18px] py-3 text-sm font-medium leading-none hover:bg-paper-2">
              Descending
            </button>
            <button
              type="button"
              aria-pressed={drone}
              onClick={toggleDrone}
              className={`flex items-center gap-2 rounded-full border px-[18px] py-3 text-sm font-medium leading-none transition-colors ${drone ? "border-fifth bg-fifth text-white" : "border-line hover:bg-paper-2"}`}
            >
              <span className={`h-2 w-2 rounded-full ${drone ? "bg-white" : "bg-switch-off"}`} />
              Drone on {pretty(tones[0].note)}
            </button>
          </div>
        </div>
      </section>

      <section aria-labelledby="neck">
        <SectionHeading
          n="01"
          id="neck"
          aside={
            <div className="flex flex-wrap gap-3">
              <Segmented
                label="Position"
                value={pos}
                onChange={setPos}
                options={[{ value: 0, label: "Full neck" }, ...positions.map((p) => ({ value: p.index, label: String(p.index) }))]}
              />
              <Segmented<LabelMode>
                label="Labels"
                value={labels === "none" ? "names" : labels}
                onChange={(v) => setSettings({ labels: v })}
                options={[
                  { value: "names", label: "Notes" },
                  { value: "degrees", label: "Degrees" },
                ]}
              />
            </div>
          }
        >
          On the neck
        </SectionHeading>
        <Fretboard dots={dots} frets={FRETS} height={210} ariaLabel={`${title} across the fretboard`} />
        <div className="mt-4 flex flex-wrap items-center gap-5 text-[13px] text-ink-2">
          {roles.map((r) => (
            <span key={r} className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full border border-ink/20" style={{ background: TONE_COLORS[r].bg }} />
              {ROLE_NAMES[r]}
            </span>
          ))}
          {box && (
            <span className="ml-auto font-mono text-xs text-muted">
              Position {box.index} · frets {box.lowFret}–{box.highFret}
            </span>
          )}
        </div>
      </section>
    </>
  );
}
