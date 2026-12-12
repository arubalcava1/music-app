"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Fretboard, type FretDot } from "@/components/fretboard/Fretboard";
import { Segmented } from "@/components/Segmented";
import { SectionHeading } from "@/components/ui";
import { bestVoicing, generateVoicings, tabString } from "@/lib/guitar/voicings";
import { strum, warmUp } from "@/lib/audio/engine";
import { useSettings, useTuning } from "@/lib/store/settings";
import { getChord } from "@/lib/theory/chords";
import { chordLabel, numeralFor, qualityFor, type ChordMode, type DiatonicChord, type HarmonicFunction, type KeyInfo } from "@/lib/theory/keys";
import { PROGRESSIONS, decodeDegrees, encodeDegrees } from "@/lib/theory/progressions";
import { chroma, pretty } from "@/lib/theory/notes";

const FN_COLOR: Record<HarmonicFunction, string> = { tonic: "var(--color-fifth)", subdominant: "var(--color-third)", dominant: "var(--color-root)" };
const FN_NAME: Record<HarmonicFunction, string> = { tonic: "Tonic", subdominant: "Sub", dominant: "Dom" };
const PATTERN: { vel: number; up: boolean }[] = [
  { vel: 1, up: false },
  { vel: 0.5, up: true },
  { vel: 0.8, up: false },
  { vel: 0.55, up: true },
];

export function KeyStudio({ keyInfo, capoTip, circle, heading }: { keyInfo: KeyInfo; capoTip: string | null; circle: React.ReactNode; heading: React.ReactNode }) {
  const tuning = useTuning();
  const capo = useSettings((s) => s.capo);
  const defaultProg = keyInfo.mode === "major" ? [0, 4, 5, 3] : [0, 5, 2, 6];
  const [mode, setMode] = useState<ChordMode>("triad");
  const [prog, setProg] = useState<number[]>(defaultProg);
  const [bpm, setBpm] = useState(92);
  const [urlReady, setUrlReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState(-1);
  const [focus, setFocus] = useState(0);
  const [copied, setCopied] = useState(false);
  const loop = useRef<{ stop: () => void } | null>(null);

  // One playable shape per diatonic chord, in the current tuning.
  const shapes = useMemo(
    () =>
      keyInfo.chords.map((c) => {
        const q = qualityFor(c, mode);
        const info = getChord(c.root, q);
        return bestVoicing(generateVoicings(info.chromas, info.rootChroma, tuning.midi, { capo, limit: 6, qualitySlug: q.slug, standardTuning: tuning.id === "standard" }));
      }),
    [keyInfo, mode, tuning, capo],
  );

  const midisOf = useCallback(
    (deg: number) => {
      const v = shapes[deg];
      if (v) return v.frets.map((f, s) => (f >= 0 ? tuning.midi[s] + f : -1)).filter((m) => m >= 0);
      const r = 40 + ((chroma(keyInfo.chords[deg].root) - 4 + 12) % 12);
      return [r, r + 7, r + 12, r + 16];
    },
    [shapes, tuning, keyInfo],
  );

  // Restore a shared progression from the URL (?p=1-5-6-4&bpm=100&chords=7|dom) after mount.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const p = decodeDegrees(q.get("p"));
    if (p) setProg(p.filter((d) => d < keyInfo.chords.length));
    if (q.get("bpm")) setBpm(clampBpm(Number(q.get("bpm")) || 92));
    const m = q.get("chords");
    if (m === "7" ) setMode("seventh");
    if (m === "dom") setMode("dom");
    // eslint-disable-next-line react-hooks/exhaustive-deps
    setUrlReady(true);
  }, []);

  // Keep the URL shareable without a navigation.
  useEffect(() => {
    if (!urlReady) return;
    const q = new URLSearchParams();
    if (prog.length && encodeDegrees(prog) !== encodeDegrees(defaultProg)) q.set("p", encodeDegrees(prog));
    if (bpm !== 92) q.set("bpm", String(bpm));
    if (mode !== "triad") q.set("chords", mode === "seventh" ? "7" : "dom");
    const s = q.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${s ? `?${s}` : ""}`);
  }, [prog, bpm, mode, urlReady]);

  const stop = useCallback(() => {
    loop.current?.stop();
    loop.current = null;
    setPlaying(false);
    setCur(-1);
  }, []);

  const start = useCallback(
    (p: number[] = prog) => {
      loop.current?.stop();
      if (!p.length) return;
      warmUp();
      const beat = 60 / bpm;
      let bar = 0;
      let timer: ReturnType<typeof setTimeout>;
      const playBar = () => {
        const ci = bar % p.length;
        setCur(ci);
        setFocus(p[ci]);
        const midis = midisOf(p[ci]);
        PATTERN.forEach((b, i) => void strum(midis, { direction: b.up ? "up" : "down", velocity: 0.8 * b.vel, gap: b.up ? 0.014 : 0.02, delay: i * beat }));
        bar++;
        timer = setTimeout(playBar, beat * 4 * 1000);
      };
      playBar();
      loop.current = { stop: () => clearTimeout(timer) };
      setPlaying(true);
    },
    [bpm, midisOf, prog],
  );

  useEffect(() => () => loop.current?.stop(), []);
  // Restart with new tempo / shapes while playing.
  const restartRef = useRef(start);
  restartRef.current = start;
  useEffect(() => {
    if (loop.current) restartRef.current();
  }, [bpm, mode, tuning.id, capo]);

  const tap = (c: DiatonicChord) => {
    warmUp();
    setFocus(c.degree);
    void strum(midisOf(c.degree));
    if (prog.length < 16) setProg((p) => [...p, c.degree]);
  };

  const focusChord = keyInfo.chords[focus] ?? keyInfo.chords[0];
  const focusShape = shapes[focusChord.degree];
  const focusInfo = getChord(focusChord.root, qualityFor(focusChord, mode));
  const dots: FretDot[] = [];
  if (focusShape)
    focusShape.frets.forEach((f, s) => {
      if (f < 0) dots.push({ string: s, fret: capo, label: "×", tone: "mute" });
      else {
        const c = (tuning.midi[s] + f) % 12;
        const t = focusInfo.tones.find((x) => x.chroma === c);
        dots.push({ string: s, fret: f, label: t ? pretty(t.note) : "", tone: t?.role ?? "other" });
      }
    });

  const slots = Array.from({ length: Math.max(8, Math.ceil(prog.length / 4) * 4) }, (_, i) => prog[i]);
  const library = PROGRESSIONS.filter((p) => p.mode === keyInfo.mode);

  return (
    <>
      <section className="flex flex-wrap items-center gap-10 pb-12 pt-12 md:gap-14 md:pt-14">
        {circle}
        <div className="min-w-0 flex-[1_1_520px]">
        {heading}
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-ink-2">Tap a chord to hear it and add it to your progression.</span>
          <Segmented<ChordMode>
            label="Chord type"
            value={mode}
            onChange={setMode}
            options={[
              { value: "triad", label: "Triads" },
              { value: "seventh", label: "Sevenths" },
              { value: "dom", label: "Blues 7ths" },
            ]}
          />
        </div>
        <div className={`grid grid-cols-4 gap-2 ${keyInfo.chords.length > 7 ? "sm:grid-cols-8" : "sm:grid-cols-7"}`}>
          {keyInfo.chords.map((c) => (
            <button
              key={c.degree}
              type="button"
              onClick={() => tap(c)}
              aria-label={`${numeralFor(c, mode)}, ${chordLabel(c, mode)}${c.borrowed ? ", borrowed from harmonic minor" : ""}: play and add`}
              className="glass flex flex-col items-center gap-2.5 rounded-[14px] border border-line-2 bg-paper-3 px-1.5 pb-3.5 pt-4 text-ink transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-ink active:scale-[.97]"
              style={{ boxShadow: `inset 0 4px 0 ${FN_COLOR[c.fn]}` }}
            >
              <span className="font-display text-[24px] leading-none md:text-[26px]">{numeralFor(c, mode)}</span>
              <span className="text-sm font-medium leading-none">{chordLabel(c, mode)}</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">{c.borrowed ? "Harm. V" : FN_NAME[c.fn]}</span>
            </button>
          ))}
        </div>
        <div className="mt-3.5 flex flex-wrap gap-[18px] text-xs text-ink-2">
          {(["tonic", "subdominant", "dominant"] as const).map((f) => (
            <span key={f} className="flex items-center gap-1.5">
              <span className="h-1 w-3.5" style={{ background: FN_COLOR[f] }} />
              {f === "tonic" ? "Tonic · home" : f === "subdominant" ? "Subdominant · away" : "Dominant · tension"}
            </span>
          ))}
        </div>
        </div>
      </section>
        <section aria-label="Progression builder" className="mt-12 slab rounded-[22px] bg-slab px-6 pb-7 pt-8 text-slab-ink md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase leading-none tracking-[0.16em] text-brass-light">Write</p>
              <h2 className="font-display text-[34px] font-[350] leading-tight tracking-[-0.02em]">Your progression in {keyInfo.name}</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-full border border-slab-line">
                <button type="button" aria-label="Slower" onClick={() => setBpm((b) => clampBpm(b - 4))} className="h-10 w-10 rounded-full text-lg hover:bg-slab-2">
                  −
                </button>
                <span className="min-w-[74px] text-center font-mono text-[13px] tabular" aria-live="polite">
                  {bpm} BPM
                </span>
                <button type="button" aria-label="Faster" onClick={() => setBpm((b) => clampBpm(b + 4))} className="h-10 w-10 rounded-full text-lg hover:bg-slab-2">
                  +
                </button>
              </div>
              <button type="button" onClick={() => setProg((p) => p.slice(0, -1))} disabled={!prog.length} className="h-[42px] rounded-full border border-slab-line px-4 text-sm font-medium hover:bg-slab-2 disabled:opacity-40">
                Undo
              </button>
              <button
                type="button"
                onClick={() => {
                  stop();
                  setProg([]);
                }}
                className="h-[42px] rounded-full border border-slab-line px-4 text-sm font-medium hover:bg-slab-2"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => (playing ? stop() : start())}
                disabled={!prog.length}
                className="h-[42px] metal rounded-full bg-brass-light px-5 text-sm font-semibold text-on-brass transition-transform hover:-translate-y-0.5 disabled:opacity-40"
              >
                {playing ? "Stop" : "Play loop"}
              </button>
            </div>
          </div>
          <div className="mt-6 grid grid-cols-4 gap-2 md:grid-cols-8">
            {slots.map((d, i) => {
              const has = d !== undefined;
              const on = playing && i === cur;
              const c = has ? keyInfo.chords[d] : null;
              return (
                <div
                  key={i}
                  className={`flex h-[104px] flex-col items-center justify-center gap-2 rounded-[14px] border transition-colors ${
                    on ? "metal border-brass-light bg-brass-light text-on-brass" : has ? "border-slab-line bg-slab-2" : "border-dashed border-slab-line text-slab-dim"
                  }`}
                >
                  <span className="font-display text-[26px] leading-none">{c ? numeralFor(c, mode) : "+"}</span>
                  <span className="text-[13px] font-medium leading-none opacity-85">{c ? chordLabel(c, mode) : "Add a chord"}</span>
                  {has && <span className="font-mono text-[10px] opacity-60">Bar {i + 1}</span>}
                </div>
              );
            })}
          </div>
          <div className="mt-6 rounded-2xl bg-paper p-4 text-ink dark:border dark:border-slab-line dark:bg-black/30 md:p-5">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 px-1">
              <span className="font-display text-xl">
                {chordLabel(focusChord, mode)} <span className="font-mono text-xs text-muted">{focusShape ? tabString(focusShape.frets, capo) : ""}</span>
              </span>
              <span className="font-mono text-xs text-muted">{focusShape?.label}</span>
            </div>
            <Fretboard dots={dots} frets={12} height={170} ariaLabel={`${chordLabel(focusChord, mode)} shape`} />
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 font-mono text-xs text-slab-muted">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard?.writeText(window.location.href);
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="rounded-full border border-slab-line px-3.5 py-2 text-slab-ink hover:bg-slab-2"
            >
              {copied ? "Link copied" : "Copy share link"}
            </button>
            {capoTip && <span>Capo idea · {capoTip}</span>}
          </div>
        </section>

        <section className="mt-14" aria-labelledby="lib">
          <SectionHeading n="02" id="lib">
            Progressions in {keyInfo.name}
          </SectionHeading>
          {library.map((p) => {
            const rowMode: ChordMode = p.dominant ? "dom" : mode === "dom" ? "seventh" : mode;
            return (
            <div key={p.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border-b border-line-2 px-3 py-[18px] transition-colors hover:bg-paper-4">
              <span className="w-full font-display text-[22px] leading-tight md:w-[240px]">{p.degrees.map((d) => numeralFor(keyInfo.chords[d], rowMode)).join(" – ")}</span>
              <span className="min-w-0 flex-[1_1_220px] font-mono text-sm text-ink-2">{p.degrees.map((d) => chordLabel(keyInfo.chords[d], rowMode)).join("  ")}</span>
              <span className="w-40 text-sm text-muted">
                {p.mood} · {p.name}
              </span>
              <button
                type="button"
                onClick={() => {
                  setProg(p.degrees);
                  if (p.dominant) setMode("dom");
                  else if (mode === "dom") setMode("seventh");
                  // let the new chord type's shapes settle before the loop starts
                  setTimeout(() => restartRef.current(p.degrees), 0);
                }}
                className="rounded-full border border-ink px-4 py-2.5 text-[13px] font-medium leading-none hover:bg-accent hover:text-accent-ink"
              >
                Load &amp; play
              </button>
            </div>
            );
          })}
        </section>
    </>
  );
}

function clampBpm(n: number) {
  return Math.max(50, Math.min(180, Math.round(n)));
}

