import { Chord, Interval } from "@tonaljs/tonal";
import { CHORD_ROOTS, DIM_ROOTS, MINOR_CHORD_ROOTS, chroma, degreeLabel, intervalName, pretty, roleOf, type ToneRole } from "./notes";

export type ChordGroup = "Triads" | "Power chords" | "Sevenths" | "Suspended & added" | "Extended";

export type ChordQuality = {
  slug: string;
  /** tonal chord type symbol */
  type: string;
  /** symbol suffix shown after the root: "", "m", "maj7"… */
  suffix: string;
  name: string;
  group: ChordGroup;
  /** other ways the symbol is written on charts (shown on the page) */
  display: string[];
  /** extra ways people type it into search */
  aliases: string[];
};

export const QUALITIES: ChordQuality[] = [
  { slug: "major", type: "M", suffix: "", name: "major", group: "Triads", display: ["M", "maj"], aliases: ["maj", "major", ""] },
  { slug: "minor", type: "m", suffix: "m", name: "minor", group: "Triads", display: ["min", "−"], aliases: ["min", "m", "-", "minor"] },
  { slug: "diminished", type: "dim", suffix: "dim", name: "diminished", group: "Triads", display: ["°"], aliases: ["dim", "°", "o"] },
  { slug: "augmented", type: "aug", suffix: "aug", name: "augmented", group: "Triads", display: ["+"], aliases: ["aug", "+"] },
  { slug: "power", type: "5", suffix: "5", name: "power chord", group: "Power chords", display: [], aliases: ["5", "power", "power chord"] },
  { slug: "dominant-7", type: "7", suffix: "7", name: "dominant 7", group: "Sevenths", display: [], aliases: ["7", "dom7", "seven"] },
  { slug: "major-7", type: "maj7", suffix: "maj7", name: "major 7", group: "Sevenths", display: ["M7", "Δ7"], aliases: ["maj7", "ma7", "major seven", "delta"] },
  { slug: "minor-7", type: "m7", suffix: "m7", name: "minor 7", group: "Sevenths", display: ["min7", "−7"], aliases: ["m7", "min7", "-7", "minor seven"] },
  { slug: "half-diminished", type: "m7b5", suffix: "m7♭5", name: "half-diminished", group: "Sevenths", display: ["ø7"], aliases: ["m7b5", "ø", "half dim", "half diminished"] },
  { slug: "diminished-7", type: "dim7", suffix: "dim7", name: "diminished 7", group: "Sevenths", display: ["°7"], aliases: ["dim7", "°7", "o7"] },
  { slug: "sus2", type: "sus2", suffix: "sus2", name: "suspended 2", group: "Suspended & added", display: [], aliases: ["sus2"] },
  { slug: "sus4", type: "sus4", suffix: "sus4", name: "suspended 4", group: "Suspended & added", display: ["sus"], aliases: ["sus4", "sus"] },
  { slug: "7sus4", type: "7sus4", suffix: "7sus4", name: "dominant 7 sus4", group: "Suspended & added", display: ["7sus"], aliases: ["7sus4", "7sus"] },
  { slug: "add9", type: "add9", suffix: "add9", name: "add 9", group: "Suspended & added", display: [], aliases: ["add9", "add2"] },
  { slug: "major-6", type: "6", suffix: "6", name: "major 6", group: "Suspended & added", display: ["M6"], aliases: ["6", "maj6"] },
  { slug: "minor-6", type: "m6", suffix: "m6", name: "minor 6", group: "Suspended & added", display: ["min6"], aliases: ["m6", "min6"] },
  { slug: "dominant-9", type: "9", suffix: "9", name: "dominant 9", group: "Extended", display: [], aliases: ["9", "dom9"] },
  { slug: "major-9", type: "maj9", suffix: "maj9", name: "major 9", group: "Extended", display: ["M9", "Δ9"], aliases: ["maj9"] },
  { slug: "minor-9", type: "m9", suffix: "m9", name: "minor 9", group: "Extended", display: ["min9", "−9"], aliases: ["m9", "min9"] },
];

export const QUALITY_BY_SLUG = Object.fromEntries(QUALITIES.map((q) => [q.slug, q])) as Record<string, ChordQuality>;
export const QUALITY_BY_TYPE = Object.fromEntries(QUALITIES.map((q) => [q.type, q])) as Record<string, ChordQuality>;

const DIM_FAMILY = new Set(["diminished", "half-diminished", "diminished-7"]);
const MINOR_FAMILY = new Set(["minor", "minor-7", "minor-6", "minor-9"]);

/** Canonical root spellings for a quality, chosen the way charts write them (G♯m, D♯°, but A♭ major). */
export function rootsForQuality(q: ChordQuality): string[] {
  if (DIM_FAMILY.has(q.slug)) return DIM_ROOTS;
  if (MINOR_FAMILY.has(q.slug)) return MINOR_CHORD_ROOTS;
  return CHORD_ROOTS;
}

/** The canonical spelling of a root (by pitch) for a quality. */
export function canonicalRoot(root: string, q: ChordQuality): string {
  const c = chroma(root);
  return rootsForQuality(q).find((r) => chroma(r) === c) ?? root;
}

export type ChordTone = {
  note: string;
  interval: string;
  degree: string;
  role: ToneRole;
  chroma: number;
  intervalName: string;
  semitones: number;
};

export type ChordInfo = {
  root: string;
  quality: ChordQuality;
  symbol: string;
  displaySymbol: string;
  title: string;
  tones: ChordTone[];
  chromas: number[];
  rootChroma: number;
};

export function getChord(root: string, quality: ChordQuality): ChordInfo {
  const c = Chord.getChord(quality.type, root);
  const tones = c.notes.map((note, i) => ({
    note,
    interval: c.intervals[i],
    degree: degreeLabel(c.intervals[i]),
    role: roleOf(c.intervals[i]),
    chroma: chroma(note),
    intervalName: intervalName(c.intervals[i]),
    semitones: Interval.semitones(c.intervals[i]) ?? 0,
  }));
  const symbol = root + quality.suffix;
  return {
    root,
    quality,
    symbol,
    displaySymbol: pretty(symbol),
    title: `${pretty(root)} ${quality.name}`,
    tones,
    chromas: tones.map((t) => t.chroma),
    rootChroma: chroma(root),
  };
}

/** Chord pages that exist: every canonical root × every quality. */
export function allChordParams() {
  return QUALITIES.flatMap((q) => rootsForQuality(q).map((root) => ({ root, quality: q })));
}

/** Close relatives on the same root ("Try instead"). */
export const RELATED: Record<string, string[]> = {
  major: ["sus2", "sus4", "add9", "major-7", "major-6"],
  minor: ["minor-7", "minor-9", "minor-6", "sus2"],
  diminished: ["diminished-7", "half-diminished", "minor"],
  augmented: ["major", "major-7", "dominant-7"],
  power: ["major", "minor", "sus4"],
  "dominant-7": ["dominant-9", "7sus4", "major", "major-7"],
  "major-7": ["major-9", "major-6", "add9", "major"],
  "minor-7": ["minor-9", "minor", "minor-6", "half-diminished"],
  "half-diminished": ["diminished-7", "minor-7", "diminished"],
  "diminished-7": ["half-diminished", "diminished", "dominant-7"],
  sus2: ["sus4", "add9", "major", "minor"],
  sus4: ["sus2", "7sus4", "major"],
  "7sus4": ["dominant-7", "sus4", "dominant-9"],
  add9: ["major", "sus2", "major-9"],
  "major-6": ["major", "major-7", "add9"],
  "minor-6": ["minor", "minor-7", "minor-9"],
  "dominant-9": ["dominant-7", "7sus4", "major-9"],
  "major-9": ["major-7", "add9", "major-6"],
  "minor-9": ["minor-7", "minor", "minor-6"],
};

/**
 * Inversions only exist in the strict sense for stacked-third triads and seventh chords.
 * Sus, add, sixth, ninth and power chords get none (C6/A is really Am7; Csus4/F isn't an "inversion").
 */
export function inversions(chord: ChordInfo): { name: string; description: string; notes: string[] }[] {
  const g = chord.quality.group;
  const ok = (g === "Triads" && chord.tones.length === 3) || (g === "Sevenths" && chord.tones.length === 4);
  if (!ok) return [];
  const labels = ["Root position", "First inversion", "Second inversion", "Third inversion"];
  const notes = chord.tones.map((t) => t.note);
  return notes.map((bass, i) => {
    const rotated = notes.slice(i).concat(notes.slice(0, i));
    return {
      name: i === 0 ? chord.displaySymbol : `${chord.displaySymbol}/${pretty(bass)}`,
      description: labels[i],
      notes: rotated.map(pretty),
    };
  });
}

/** Identify a set of chromas (with a known root) as one of our qualities. */
export function identifyQuality(rootChroma: number, chromas: number[]): ChordQuality | null {
  const set = new Set(chromas.map((c) => (c - rootChroma + 12) % 12));
  for (const q of QUALITIES) {
    const c = Chord.getChord(q.type, "C");
    const qs = new Set(c.notes.map((n) => chroma(n)));
    if (qs.size === set.size && [...qs].every((x) => set.has(x))) return q;
  }
  return null;
}
