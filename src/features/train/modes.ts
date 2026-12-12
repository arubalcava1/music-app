import type { FretDot } from "@/components/fretboard/Fretboard";
import { playNote, strum } from "@/lib/audio/engine";
import { bestVoicing, generateVoicings } from "@/lib/guitar/voicings";
import { STANDARD } from "@/lib/guitar/tunings";
import { QUALITY_BY_SLUG, canonicalRoot, getChord } from "@/lib/theory/chords";
import { SHARP_NAMES, midiToName, pretty } from "@/lib/theory/notes";

import { MODE_META, type ModeId } from "./meta";
export { MODE_LIST, type ModeId } from "./meta";

export type Level = { id: string; name: string; items: string[] };
export type Answer = { key: string; label: string; sub?: string };
export type Ctx = { open: number[]; names: string[]; capo: number; direction: "up" | "down" | "together"; reference: boolean; anyOctave: boolean };

export type Question = {
  item: string;
  /** play (or replay) the question */
  play: () => void;
  /** play the user's wrong answer, then the right one */
  compare: (picked: string) => void;
  isCorrect: (picked: string) => boolean;
  /** neck dots that reveal the answer */
  reveal: (picked: string | null) => FretDot[];
  answerText: string;
};

export type Mode = {
  id: ModeId;
  title: string;
  h1: string;
  prompt: string;
  blurb: string;
  answerType: "pad" | "neck";
  levels: (ctx: Ctx) => Level[];
  answers: (level: Level, ctx: Ctx) => Answer[];
  itemLabel: (item: string, ctx: Ctx) => string;
  make: (item: string, ctx: Ctx) => Question;
};

const ORD = ["6th", "5th", "4th", "3rd", "2nd", "1st"];

/** Pad label for string s in the current tuning (with the capo). The top string is lower-case when it shares a letter with the bottom one, as in E…e. */
function stringLabel(s: number, ctx: Ctx) {
  const name = (k: number) => pretty(SHARP_NAMES[(ctx.open[k] + ctx.capo) % 12]);
  const n = name(s);
  return s === 5 && n === name(0) ? n.toLowerCase() : n;
}
function stringName(s: number, ctx: Ctx) {
  const n = pretty(SHARP_NAMES[(ctx.open[s] + ctx.capo) % 12]);
  if (s === 0 && n === stringLabel(5, ctx).toUpperCase()) return `low ${n}`;
  if (s === 5 && n.toLowerCase() === stringLabel(5, ctx)) return `high ${n}`;
  return `${ORD[s]} (${n})`;
}

const INTERVALS: Record<string, { short: string; name: string }> = {
  "1": { short: "m2", name: "Minor 2nd" },
  "2": { short: "M2", name: "Major 2nd" },
  "3": { short: "m3", name: "Minor 3rd" },
  "4": { short: "M3", name: "Major 3rd" },
  "5": { short: "P4", name: "Perfect 4th" },
  "6": { short: "TT", name: "Tritone" },
  "7": { short: "P5", name: "Perfect 5th" },
  "8": { short: "m6", name: "Minor 6th" },
  "9": { short: "M6", name: "Major 6th" },
  "10": { short: "m7", name: "Minor 7th" },
  "11": { short: "M7", name: "Major 7th" },
  "12": { short: "P8", name: "Octave" },
};

export const NECK_FRETS = 12;
const rand = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));

function chordMidis(rootPc: number, slug: string) {
  const open = STANDARD.midi;
  const info = getChord(SHARP_NAMES[rootPc], QUALITY_BY_SLUG[slug]);
  const v = bestVoicing(generateVoicings(info.chromas, info.rootChroma, open, { limit: 6, maxFret: 9, qualitySlug: slug, standardTuning: true }));
  if (v) return v.frets.map((f, s) => (f >= 0 ? open[s] + f : -1)).filter((m) => m >= 0);
  const bass = 40 + ((rootPc - 4 + 12) % 12);
  return [bass, ...info.tones.map((t) => bass + 12 + ((t.chroma - rootPc + 12) % 12))];
}

const pick = (id: ModeId) => ({ title: MODE_META[id].title, h1: MODE_META[id].h1, blurb: MODE_META[id].blurb });

export const MODES: Record<ModeId, Mode> = {
  strings: {
    id: "strings",
    ...pick("strings"),
    prompt: "Which string did you hear?",
    answerType: "pad",
    levels: () => [
      { id: "low", name: "Low three", items: ["0", "1", "2"] },
      { id: "high", name: "High three", items: ["3", "4", "5"] },
      { id: "all", name: "All six", items: ["0", "1", "2", "3", "4", "5"] },
    ],
    answers: (level, ctx) => level.items.map((i) => ({ key: i, label: stringLabel(+i, ctx), sub: `${ORD[+i]} string` })),
    itemLabel: (i, ctx) => stringLabel(+i, ctx),
    make: (item, ctx) => {
      const s = +item;
      const m = (k: number) => ctx.open[k] + ctx.capo;
      return {
        item,
        play: () => {
          if (ctx.reference) {
            void playNote(m(0));
            void playNote(m(s), { delay: 1.1 });
          } else void playNote(m(s));
        },
        compare: (p) => {
          void playNote(m(+p));
          void playNote(m(s), { delay: 1.2 });
        },
        isCorrect: (p) => p === item,
        reveal: (p) => [
          { string: s, fret: ctx.capo, label: stringLabel(s, ctx), tone: "good" },
          ...(p !== null && p !== item ? [{ string: +p, fret: ctx.capo, label: stringLabel(+p, ctx), tone: "bad" as const }] : []),
        ],
        answerText: `the ${stringName(s, ctx)} string`,
      };
    },
  },

  notes: {
    id: "notes",
    ...pick("notes"),
    prompt: "Tap where that note lives.",
    answerType: "neck",
    levels: (ctx) =>
      [
        { id: "first", name: "Frets 0–4", hi: 4 },
        { id: "mid", name: "Frets 0–7", hi: 7 },
        { id: "twelve", name: "Frets 0–12", hi: 12 },
      ].map((l) => {
        const set = new Set<number>();
        for (let s = 0; s < 6; s++) for (let f = ctx.capo; f <= ctx.capo + l.hi; f++) set.add(ctx.open[s] + f);
        return { id: l.id, name: l.name, items: [...set].sort((a, b) => a - b).map(String) };
      }),
    answers: () => [],
    itemLabel: (i) => pretty(midiToName(+i)),
    make: (item, ctx) => {
      const midi = +item;
      const ok = (p: string) => (ctx.anyOctave ? +p % 12 === midi % 12 : +p === midi);
      return {
        item,
        play: () => void playNote(midi),
        compare: (p) => {
          void playNote(+p);
          void playNote(midi, { delay: 1.2 });
        },
        isCorrect: ok,
        reveal: (p) => {
          const out: FretDot[] = [];
          for (let s = 0; s < 6; s++)
            for (let f = ctx.capo; f <= Math.min(NECK_FRETS, ctx.capo + 12); f++) {
              const m = ctx.open[s] + f;
              if (ctx.anyOctave ? m % 12 === midi % 12 : m === midi) out.push({ string: s, fret: f, label: pretty(SHARP_NAMES[m % 12]), tone: "good" });
            }
          return out;
        },
        answerText: pretty(midiToName(midi)),
      };
    },
  },

  intervals: {
    id: "intervals",
    ...pick("intervals"),
    prompt: "How far apart were those two notes?",
    answerType: "pad",
    levels: () => [
      { id: "basic", name: "Starter", items: ["4", "5", "7", "12"] },
      { id: "plus", name: "Common", items: ["2", "3", "4", "5", "7", "9", "10", "12"] },
      { id: "all", name: "All twelve", items: Object.keys(INTERVALS) },
    ],
    answers: (level) => level.items.map((i) => ({ key: i, label: INTERVALS[i].short, sub: INTERVALS[i].name })),
    itemLabel: (i) => INTERVALS[i].short,
    make: (item, ctx) => {
      const n = +item;
      const root = rand(45, 57);
      const pair = (k: number) => {
        if (ctx.direction === "together") {
          void playNote(root);
          void playNote(root + k);
        } else if (ctx.direction === "down") {
          void playNote(root + k);
          void playNote(root, { delay: 0.75 });
        } else {
          void playNote(root);
          void playNote(root + k, { delay: 0.75 });
        }
      };
      return {
        item,
        play: () => pair(n),
        compare: (p) => {
          pair(+p);
          setTimeout(() => pair(n), 1900);
        },
        isCorrect: (p) => p === item,
        reveal: () => [],
        answerText: INTERVALS[item].name.toLowerCase(),
      };
    },
  },

  chords: {
    id: "chords",
    ...pick("chords"),
    prompt: "What kind of chord was that?",
    answerType: "pad",
    levels: () => [
      { id: "mm", name: "Major / minor", items: ["major", "minor"] },
      { id: "triads", name: "All triads", items: ["major", "minor", "diminished", "augmented"] },
      { id: "sevenths", name: "Sevenths", items: ["major-7", "minor-7", "dominant-7", "half-diminished"] },
    ],
    answers: (level) => level.items.map((i) => ({ key: i, label: labelForQuality(i), sub: QUALITY_BY_SLUG[i].name })),
    itemLabel: (i) => labelForQuality(i),
    make: (item, ctx) => {
      const pc = rand(0, 11);
      const sound = (slug: string, delay = 0) => void strum(chordMidis(pc, slug), { delay });
      return {
        item,
        play: () => sound(item),
        compare: (p) => {
          sound(p);
          sound(item, 1.8);
        },
        isCorrect: (p) => p === item,
        reveal: () => [],
        answerText: `${pretty(canonicalRoot(SHARP_NAMES[pc], QUALITY_BY_SLUG[item]))} ${QUALITY_BY_SLUG[item].name}`,
      };
    },
  },
};

function labelForQuality(slug: string) {
  const map: Record<string, string> = { major: "Major", minor: "Minor", diminished: "Dim", augmented: "Aug", "major-7": "maj7", "minor-7": "m7", "dominant-7": "7", "half-diminished": "m7♭5" };
  return map[slug] ?? slug;
}

