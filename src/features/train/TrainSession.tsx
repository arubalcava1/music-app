"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Fretboard, type FretDot } from "@/components/fretboard/Fretboard";
import { Segmented } from "@/components/Segmented";
import { Toggle } from "@/components/site/InstrumentMenu";
import { warmUp } from "@/lib/audio/engine";
import { useSettings, useTuning } from "@/lib/store/settings";
import { useTraining, weightFor } from "@/lib/store/training";
import { MODES, MODE_LIST, NECK_FRETS, type Ctx, type ModeId, type Question } from "./modes";

type Result = { item: string; picked: string; correct: boolean };

export function TrainSession({ modeId }: { modeId: ModeId }) {
  const mode = MODES[modeId];
  const tuning = useTuning();
  const capo = useSettings((s) => s.capo);
  const stats = useTraining((t) => t.modes[modeId]);
  const record = useTraining((t) => t.record);

  const [levelIdx, setLevelIdx] = useState(modeId === "notes" ? 0 : modeId === "strings" ? 2 : 0);
  const [rounds, setRounds] = useState(10);
  const [direction, setDirection] = useState<Ctx["direction"]>("up");
  const [reference, setReference] = useState(false);
  const [anyOctave, setAnyOctave] = useState(false);

  const ctx: Ctx = useMemo(() => ({ open: tuning.midi, names: tuning.notes, capo, direction, reference, anyOctave }), [tuning, capo, direction, reference, anyOctave]);
  const levels = useMemo(() => mode.levels(ctx), [mode, ctx]);
  const level = levels[Math.min(levelIdx, levels.length - 1)];
  const answers = mode.answers(level, ctx);

  const [results, setResults] = useState<Result[]>([]);
  const [q, setQ] = useState<Question | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pulse, setPulse] = useState(0);
  const lastItem = useRef<string | null>(null);

  const pick = useCallback(
    (res: Result[]) => {
      const misses = new Map<string, number>();
      res.forEach((r) => !r.correct && misses.set(r.item, (misses.get(r.item) ?? 0) + 1));
      const pool = level.items.filter((i) => level.items.length < 3 || i !== lastItem.current);
      const w = pool.map((i) => weightFor(stats?.items[i], misses.get(i) ?? 0));
      let x = Math.random() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < pool.length; i++) {
        x -= w[i];
        if (x <= 0) return pool[i];
      }
      return pool[pool.length - 1];
    },
    [level, stats],
  );

  const ask = useCallback(
    (res: Result[], autoplay: boolean) => {
      const item = pick(res);
      lastItem.current = item;
      const next = mode.make(item, ctx);
      setQ(next);
      setPicked(null);
      if (autoplay) {
        warmUp();
        next.play();
        setPulse((p) => p + 1);
      }
    },
    [ctx, mode, pick],
  );

  // New session whenever the setup changes.
  useEffect(() => {
    setResults([]);
    setDone(false);
    ask([], false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modeId, level.id, rounds, ctx]);

  const answered = picked !== null;
  const correct = answered && q ? q.isCorrect(picked) : false;

  const replay = useCallback(() => {
    if (!q) return;
    warmUp();
    q.play();
    setPulse((p) => p + 1);
  }, [q]);

  const answer = useCallback(
    (key: string) => {
      if (!q || answered || done) return;
      const ok = q.isCorrect(key);
      setPicked(key);
      setResults((r) => [...r, { item: q.item, picked: key, correct: ok }]);
    },
    [q, answered, done],
  );

  const next = useCallback(() => {
    if (!answered) return;
    if (results.length >= rounds) {
      setDone(true);
      record(
        modeId,
        results.map((r) => ({ item: r.item, correct: r.correct })),
      );
      return;
    }
    ask(results, true);
  }, [answered, results, rounds, record, modeId, ask]);

  const restart = () => {
    setResults([]);
    setDone(false);
    ask([], true);
  };

  // Keyboard: 1–9 answer, Space replays, Enter moves on.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [role=dialog]")) return;
      if (e.key === " ") {
        e.preventDefault();
        replay();
      } else if (e.key === "Enter") {
        if (answered) {
          e.preventDefault();
          next();
        }
      } else if (/^[1-9]$/.test(e.key) && mode.answerType === "pad") {
        const a = answers[+e.key - 1];
        if (a) answer(a.key);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [replay, next, answer, answers, answered, mode.answerType]);

  const score = results.filter((r) => r.correct).length;
  let streak = 0;
  for (let i = results.length - 1; i >= 0 && results[i].correct; i--) streak++;
  const roundNo = Math.min(rounds, results.length + (answered ? 0 : 1));

  // Neck: in "notes" mode it's the answer surface; otherwise it shows the reveal.
  const neckDots: FretDot[] = useMemo(() => {
    if (!q) return [];
    if (answered) {
      const dots = q.reveal(picked);
      if (mode.answerType === "neck" && picked && !correct) {
        const pm = +picked;
        for (let s = 0; s < 6; s++)
          for (let f = capo; f <= NECK_FRETS; f++) if (tuning.midi[s] + f === pm && !dots.some((d) => d.string === s && d.fret === f)) dots.push({ string: s, fret: f, tone: "bad", label: "✕", small: true });
      }
      return dots;
    }
    if (mode.answerType === "pad" && modeId === "strings") return tuning.midi.map((_, s) => ({ string: s, fret: capo, label: "?", tone: "open" as const }));
    return [];
  }, [q, answered, picked, correct, mode.answerType, modeId, tuning, capo]);

  const perItem = level.items.map((i) => {
    const r = results.filter((x) => x.item === i);
    const c = r.filter((x) => x.correct).length;
    return { item: i, label: mode.itemLabel(i, ctx), a: r.length, c };
  });
  const shownBars = modeId === "notes" ? perItem.filter((p) => p.a > 0) : perItem;
  const weakest = [...perItem].filter((p) => p.a > p.c).sort((a, b) => b.a - b.c - (a.a - a.c))[0];

  // Results heatmap for the neck mode: every asked position coloured by accuracy.
  const heatDots: FretDot[] = useMemo(() => {
    if (modeId !== "notes") return [];
    const out: FretDot[] = [];
    perItem
      .filter((p) => p.a > 0)
      .forEach((p) => {
        const midi = +p.item;
        for (let s = 0; s < 6; s++)
          for (let f = capo; f <= NECK_FRETS; f++)
            if (tuning.midi[s] + f === midi) out.push({ string: s, fret: f, label: `${p.c}/${p.a}`, tone: p.c === p.a ? "good" : p.c === 0 ? "bad" : "third", small: false });
      });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  return (
    <main className="mx-auto max-w-[1280px] px-5 pb-16 md:px-8">
      <section className="flex flex-wrap items-end justify-between gap-6 pb-7 pt-12">
        <div>
          <p className="mb-3.5 text-xs font-semibold uppercase leading-none tracking-[0.16em] text-brass-ink">Ear training</p>
          <h1 className="font-display text-[clamp(42px,5.6vw,72px)] font-[350] leading-[0.95] tracking-[-0.035em]">{mode.h1}</h1>
        </div>
        <nav aria-label="Training modes" className="flex flex-wrap rounded-full bg-paper-2 p-1">
          {MODE_LIST.map((m) => (
            <Link
              key={m}
              href={`/train/${m}`}
              aria-current={m === modeId ? "page" : undefined}
              className={`rounded-full px-4 py-2.5 text-sm font-medium leading-none ${m === modeId ? "metal bg-accent text-accent-ink" : "text-ink hover:bg-paper-3"}`}
            >
              {MODES[m].title}
            </Link>
          ))}
        </nav>
      </section>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Segmented label="Level" value={levelIdx} onChange={setLevelIdx} options={levels.map((l, i) => ({ value: i, label: l.name }))} />
        <Segmented label="Rounds" value={rounds} onChange={setRounds} options={[{ value: 10, label: "10 rounds" }, { value: 20, label: "20" }]} />
        {modeId === "intervals" && (
          <Segmented
            label="Direction"
            value={direction}
            onChange={setDirection}
            options={[
              { value: "up", label: "Rising" },
              { value: "down", label: "Falling" },
              { value: "together", label: "Together" },
            ]}
          />
        )}
        {modeId === "strings" && (
          <label className="flex items-center gap-2.5 rounded-full border border-line px-3.5 py-1.5 text-[13px] font-medium">
            <Toggle on={reference} onChange={setReference} label="Play the low string first as a reference" />
            Reference note first
          </label>
        )}
        {modeId === "notes" && (
          <label className="flex items-center gap-2.5 rounded-full border border-line px-3.5 py-1.5 text-[13px] font-medium">
            <Toggle on={anyOctave} onChange={setAnyOctave} label="Any octave counts" />
            Any octave counts
          </label>
        )}
      </div>

      {!done ? (
        <div className="flex flex-wrap items-start gap-6">
          <section aria-label="Question" className="min-w-0 flex-[1_1_700px] glass rounded-3xl border border-line-2 bg-paper-3 px-5 pb-8 pt-7 md:px-9">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="font-mono text-[13px] text-ink-2 tabular" aria-live="polite">
                Round {roundNo} of {rounds}
              </span>
              <div aria-hidden className="flex flex-1 justify-end gap-1">
                {Array.from({ length: rounds }, (_, i) => (
                  <span
                    key={i}
                    className="h-1.5 max-w-7 flex-1 rounded-full"
                    style={{ background: i < results.length ? (results[i].correct ? "var(--color-fifth)" : "var(--color-root)") : i === results.length ? "var(--color-ink)" : "var(--color-line-2)" }}
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-col items-center gap-3.5 pb-8 pt-10">
              <button
                key={pulse}
                type="button"
                onClick={replay}
                aria-label="Play the sound again"
                className={`flex h-[116px] w-[116px] items-center justify-center metal rounded-full bg-accent text-accent-ink shadow-[0_18px_40px_-16px_rgba(28,26,23,.6)] transition-transform hover:scale-105 active:scale-95 ${pulse ? "pulse-ring" : ""}`}
              >
                <svg aria-hidden width="34" height="34" viewBox="0 0 12 12">
                  <path d="M3 1.5l7.5 4.5L3 10.5z" fill="currentColor" />
                </svg>
              </button>
              <span className="font-mono text-[13px] text-muted">{pulse ? "Play again · Space" : "Press play to begin"}</span>
              <h2 className="mt-2.5 text-center font-display text-[28px] leading-tight md:text-[30px]">
                {answered ? (correct ? "Nicely heard." : "Close. Listen again.") : mode.prompt}
              </h2>
            </div>

            {mode.answerType === "pad" && (
              <div className="grid gap-2.5" style={{ gridTemplateColumns: `repeat(${answers.length <= 6 ? answers.length : 4}, minmax(0,1fr))` }}>
                {answers.map((a, i) => {
                  const isRight = answered && q?.isCorrect(a.key);
                  const isWrong = answered && picked === a.key && !isRight;
                  return (
                    <button
                      key={a.key}
                      type="button"
                      onClick={() => answer(a.key)}
                      disabled={answered}
                      aria-label={`${a.label}${a.sub ? `, ${a.sub}` : ""} (key ${i + 1})`}
                      className={`flex flex-col items-center gap-2.5 rounded-2xl border-[1.5px] px-1.5 pb-4 pt-[18px] transition-[transform,background,border-color] duration-150 active:scale-[.97] ${
                        isRight ? "border-fifth bg-fifth text-white" : isWrong ? "border-root bg-root text-white" : "border-line bg-paper text-ink enabled:hover:border-ink"
                      }`}
                    >
                      <span className="font-display text-[32px] leading-none md:text-[36px]">{a.label}</span>
                      {a.sub && <span className="font-mono text-[11px] leading-tight opacity-75">{a.sub}</span>}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-5 flex min-h-16 flex-wrap items-center justify-between gap-4">
              <p className={`font-display text-xl leading-snug ${correct ? "text-good" : "text-bad"}`} aria-live="polite">
                {answered && q ? (correct ? `Correct — ${q.answerText}.` : `That was ${q.answerText}.`) : ""}
              </p>
              <div className="flex gap-2">
                {answered && !correct && q && picked && (
                  <button type="button" onClick={() => q.compare(picked)} className="rounded-full border border-ink px-4 py-3 text-sm font-medium leading-none hover:bg-paper-2">
                    Hear both
                  </button>
                )}
                {answered && (
                  <button type="button" onClick={next} className="metal rounded-full bg-accent px-5 py-[13px] text-sm font-medium leading-none text-accent-ink hover:-translate-y-0.5">
                    {results.length >= rounds ? "See results" : "Next →"}
                  </button>
                )}
              </div>
            </div>

            {(mode.answerType === "neck" || modeId === "strings") && (
              <div className="mt-3">
                <Fretboard
                  dots={neckDots}
                  frets={mode.answerType === "neck" ? NECK_FRETS : 7}
                  height={mode.answerType === "neck" ? 190 : 150}
                  showNumbers={mode.answerType === "neck"}
                  playable={false}
                  onCell={mode.answerType === "neck" && !answered ? (_s, _f, midi) => answer(String(midi)) : undefined}
                  ariaLabel={mode.answerType === "neck" ? "Fretboard: tap to answer" : "Fretboard showing the answer"}
                />
              </div>
            )}
          </section>

          <aside aria-label="Session stats" className="flex min-w-[260px] flex-[0_1_320px] flex-col gap-4">
            <div className="rounded-[20px] border border-line-2 p-6">
              <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">This session</p>
              <div className="flex gap-7">
                <Stat value={results.length ? `${Math.round((score / results.length) * 100)}%` : "–"} label="Accuracy" />
                <Stat value={String(streak)} label="In a row" />
              </div>
            </div>
            <div className="rounded-[20px] border border-line-2 p-6">
              <p className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{modeId === "notes" ? "Notes so far" : "By answer"}</p>
              {shownBars.length === 0 && <p className="text-sm text-muted">Answer a few to see your pattern.</p>}
              {shownBars.slice(0, 10).map((b) => (
                <Bar key={b.item} {...b} />
              ))}
              <p className="mt-3.5 text-xs leading-relaxed text-muted">The ones you miss come up more often.</p>
            </div>
            <p className="px-2 font-mono text-xs leading-relaxed text-muted">{mode.answerType === "pad" ? "Keys 1–9 answer · Space replays · Enter next" : "Space replays · Enter next"}</p>
          </aside>
        </div>
      ) : (
        <section aria-label="Results" className="rise flex flex-col gap-10 slab rounded-3xl bg-slab p-8 text-slab-ink md:p-14">
          <div className="flex flex-wrap items-center gap-10 md:gap-14">
            <div className="flex h-[200px] w-[200px] items-center justify-center rounded-full" style={{ background: `conic-gradient(var(--color-brass-light) ${(score / rounds) * 360}deg, var(--color-slab-track) 0)` }}>
              <div className="flex h-[164px] w-[164px] flex-col items-center justify-center gap-1 rounded-full bg-slab">
                <span className="font-display text-[54px] leading-none">{score}</span>
                <span className="font-mono text-xs text-slab-muted">of {rounds}</span>
              </div>
            </div>
            <div className="min-w-0 flex-[1_1_360px]">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-brass-light">Session complete</p>
              <h2 className="font-display text-[44px] font-[350] leading-[1.05] tracking-[-0.03em] md:text-[48px]">
                {score / rounds >= 0.9 ? "Your ears are tuned." : score / rounds >= 0.6 ? "Solid. Getting there." : "A good start."}
              </h2>
              <p className="mb-7 mt-3.5 text-base text-slab-muted">
                {weakest ? `${weakest.label} tripped you up most. It will come up more next time.` : "No misses. Try a harder level next."}
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button type="button" onClick={restart} className="metal rounded-full bg-brass-light px-[22px] py-[15px] text-[15px] font-semibold leading-none text-on-brass hover:-translate-y-0.5">
                  Go again
                </button>
                <Link href="/train" className="rounded-full border border-slab-dim px-[22px] py-[14px] text-[15px] font-medium leading-none text-slab-ink hover:bg-slab-2">
                  All modes
                </Link>
              </div>
            </div>
          </div>
          {modeId === "notes" && heatDots.length > 0 && (
            <div className="rounded-2xl bg-paper p-4 text-ink dark:border dark:border-slab-line dark:bg-black/30 md:p-6">
              <p className="mb-3 font-mono text-xs text-muted">Where you found it, and where you didn’t</p>
              <Fretboard dots={heatDots} frets={NECK_FRETS} height={180} playable={false} ariaLabel="Results heatmap on the fretboard" />
            </div>
          )}
          {modeId !== "notes" && (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-8 gap-y-1">
              {perItem.map((b) => (
                <Bar key={b.item} {...b} dark />
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-display text-[40px] leading-none tabular">{value}</div>
      <div className="mt-1.5 text-xs text-muted">{label}</div>
    </div>
  );
}

function Bar({ label, a, c, dark }: { label: string; a: number; c: number; dark?: boolean }) {
  const pct = a ? (c / a) * 100 : 0;
  return (
    <div className="flex items-center gap-3 py-[7px]">
      <span className="w-12 font-display text-lg leading-none">{label}</span>
      <span className={`h-2 flex-1 overflow-hidden rounded ${dark ? "bg-slab-track" : "bg-paper-2"}`}>
        <span className="block h-full rounded" style={{ width: `${pct}%`, background: a && c / a < 0.6 ? "var(--color-root)" : "var(--color-fifth)" }} />
      </span>
      <span className={`w-9 text-right font-mono text-xs tabular ${dark ? "text-slab-muted" : "text-ink-2"}`}>{a ? `${c}/${a}` : "–"}</span>
    </div>
  );
}
