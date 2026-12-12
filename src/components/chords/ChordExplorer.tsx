"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Fretboard, type FretDot } from "@/components/fretboard/Fretboard";
import { ChordDiagram } from "@/components/fretboard/ChordDiagram";
import { Segmented } from "@/components/Segmented";
import { PlayIcon, SectionHeading } from "@/components/ui";
import { generateVoicings, tabString } from "@/lib/guitar/voicings";
import { playSequence, strum, warmUp } from "@/lib/audio/engine";
import { useSettings, useTuning } from "@/lib/store/settings";
import { SHARP_NAMES, pretty, type ToneRole } from "@/lib/theory/notes";
import { labelFor, lookupFrom } from "@/lib/ui/labels";
import { ROLE_TEXT, TONE_COLORS } from "@/lib/ui/tones";

type Tone = { note: string; chroma: number; degree: string; role: ToneRole; intervalName: string };

type Props = {
  heading: React.ReactNode;
  title: string;
  rootChroma: number;
  qualitySlug: string;
  tones: Tone[];
};

const FRETS = 15;

export function ChordExplorer({ heading, title, rootChroma, qualitySlug, tones }: Props) {
  const tuning = useTuning();
  const capo = useSettings((s) => s.capo);
  const labels = useSettings((s) => s.labels);
  const [sel, setSel] = useState(0);
  const [view, setView] = useState<"one" | "all">("one");
  const [hot, setHot] = useState<number | null>(null);
  const cancel = useRef<() => void>(() => {});

  const chromas = useMemo(() => tones.map((t) => t.chroma), [tones]);
  const lookup = useMemo(() => lookupFrom(tones, (c) => SHARP_NAMES[c]), [tones]);
  const voicings = useMemo(
    () => generateVoicings(chromas, rootChroma, tuning.midi, { capo, maxFret: FRETS, limit: 6, qualitySlug, standardTuning: tuning.id === "standard" }),
    [chromas, rootChroma, tuning, capo, qualitySlug],
  );

  useEffect(() => setSel(0), [tuning.id, capo]);
  useEffect(() => () => cancel.current(), []);

  const cur = voicings[Math.min(sel, voicings.length - 1)];
  const roleOf = (c: number): ToneRole => lookup.role(c) ?? "other";

  const sounding = (v = cur) =>
    v ? v.frets.map((f, s) => ({ s, f })).filter((x) => x.f >= 0) : [];

  const doStrum = (direction: "down" | "up" = "down", v = cur) => {
    warmUp();
    void strum(sounding(v).map((x) => tuning.midi[x.s] + x.f), { direction });
  };
  const doArp = () => {
    warmUp();
    cancel.current();
    const notes = sounding();
    cancel.current = playSequence(notes.map((x) => tuning.midi[x.s] + x.f), {
      gap: 0.2,
      onStep: (i) => setHot(notes[i].s),
      onDone: () => setHot(null),
    });
  };

  const dots: FretDot[] = [];
  if (cur) {
    if (view === "all") {
      for (let s = 0; s < 6; s++)
        for (let f = capo; f <= FRETS; f++) {
          const c = (tuning.midi[s] + f) % 12;
          const role = lookup.role(c);
          if (role) dots.push({ string: s, fret: f, label: labelFor(c, labels, lookup), tone: role, small: cur.frets[s] !== f });
        }
    } else {
      cur.frets.forEach((f, s) => {
        if (f < 0) dots.push({ string: s, fret: capo, label: "×", tone: "mute" });
        else {
          const c = (tuning.midi[s] + f) % 12;
          dots.push({ string: s, fret: f, label: labelFor(c, labels, lookup), tone: roleOf(c), hot: hot === s });
        }
      });
    }
  }

  return (
    <>
      <section className="flex flex-wrap items-end justify-between gap-10 pb-10 pt-12 md:pt-16">
        <div className="rise min-w-0">{heading}</div>
        <div className="flex flex-col gap-4 md:items-end">
          <div className="flex flex-wrap gap-2.5">
            {tones.map((t) => (
              <div
                key={t.note}
                className="glass w-[118px] rounded-[14px] border border-line-2 bg-paper-3 px-4 pb-4 pt-3.5"
                style={{ borderTop: `4px solid ${TONE_COLORS[t.role].bg}` }}
              >
                <div className="font-mono text-[11px] text-muted">{t.degree}</div>
                <div className="mt-2.5 font-display text-[38px] leading-none">{pretty(t.note)}</div>
                <div className="mt-1.5 text-xs text-ink-2">{t.intervalName}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => doStrum("down")} className="flex items-center gap-2 metal rounded-full bg-accent px-5 py-[13px] text-sm font-medium leading-none text-accent-ink transition-transform hover:-translate-y-0.5">
              <PlayIcon /> Strum
            </button>
            <button type="button" onClick={doArp} className="rounded-full border border-ink px-[18px] py-3 text-sm font-medium leading-none hover:bg-paper-2">
              Arpeggio
            </button>
            <button type="button" onClick={() => doStrum("up")} className="rounded-full border border-line px-[18px] py-3 text-sm font-medium leading-none hover:bg-paper-2">
              Strum up ↑
            </button>
          </div>
        </div>
      </section>

      <section aria-labelledby="neck">
        <SectionHeading
          n="01"
          id="neck"
          aside={
            <Segmented
              label="Fretboard view"
              value={view}
              onChange={setView}
              options={[
                { value: "one", label: "This voicing" },
                { value: "all", label: `Every ${tones.map((t) => pretty(t.note)).join(", ")}` },
              ]}
            />
          }
        >
          On the neck
        </SectionHeading>
        <Fretboard dots={dots} frets={FRETS} height={200} ariaLabel={`${title} on the fretboard`} />
      </section>

      <section className="mt-14 flex flex-wrap gap-8">
        <div className="min-w-0 flex-[1_1_600px]">
          <SectionHeading n="02">Voicings up the neck</SectionHeading>
          {voicings.length === 0 ? (
            <p className="text-ink-2">No comfortable shapes in this tuning. Try another tuning or remove the capo.</p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
              {voicings.map((v, i) => (
                <button
                  key={v.frets.join(",")}
                  type="button"
                  aria-pressed={i === sel}
                  onClick={() => {
                    setSel(i);
                    setView("one");
                    doStrum("down", v);
                  }}
                  className={`flex flex-col gap-2.5 rounded-[14px] border p-[18px] text-left transition-colors ${
                    i === sel ? "border-ink bg-paper-3" : "border-line-2 hover:border-ink"
                  }`}
                >
                  <span className="flex w-full items-center justify-between font-mono text-[11px]">
                    <span className="text-brass-ink">{v.curated ? "Common shape" : v.detail}</span>
                  </span>
                  <span className="font-display text-2xl leading-tight">{v.label}</span>
                  <span className="font-mono text-[15px] font-medium tracking-[0.12em] text-ink-2">{tabString(v.frets, capo)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {cur && (
          <aside aria-label="Chord diagram" className="flex flex-[0_1_300px] flex-col items-center gap-3 glass self-start rounded-[18px] border border-line-2 bg-paper-3 px-6 pb-5 pt-6">
            <div className="flex w-full justify-between font-mono text-[11px] text-muted">
              <span>{cur.label}</span>
              <span>fingers</span>
            </div>
            <ChordDiagram voicing={cur} openMidi={tuning.midi} roleOf={roleOf} nameOf={(c) => lookup.name(c)} title={title} capo={capo} />
            <div className="flex flex-wrap justify-center gap-3 text-xs" aria-hidden>
              {tones.map((t) => (
                <span key={t.note} className="font-medium" style={{ color: ROLE_TEXT[t.role] }}>
                  {t.degree} {pretty(t.note)}
                </span>
              ))}
            </div>
          </aside>
        )}
      </section>
    </>
  );
}
