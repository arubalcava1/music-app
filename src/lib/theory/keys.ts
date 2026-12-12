import { Scale } from "@tonaljs/tonal";
import { chroma, noteToSlug, pretty } from "./notes";
import { QUALITIES, QUALITY_BY_TYPE, type ChordQuality } from "./chords";

export type KeyMode = "major" | "minor";
export type HarmonicFunction = "tonic" | "subdominant" | "dominant";

export type DiatonicChord = {
  /** 0–6 = scale degrees; 7 = the major V borrowed from harmonic minor (minor keys only) */
  degree: number;
  root: string;
  triad: ChordQuality;
  seventh: ChordQuality;
  numeral: string;
  numeral7: string;
  fn: HarmonicFunction;
  /** true for the harmonic-minor V, which isn't in the natural-minor scale */
  borrowed?: boolean;
};

/** How chords are voiced in the studio: plain triads, diatonic sevenths, or all dominant 7ths (blues). */
export type ChordMode = "triad" | "seventh" | "dom";

export type KeyInfo = {
  slug: string;
  tonic: string;
  mode: KeyMode;
  name: string;
  signature: string;
  accidentals: number;
  relative: { tonic: string; mode: KeyMode; slug: string; name: string };
  scale: string[];
  chords: DiatonicChord[];
};

/** Circle of fifths, clockwise from C. Inner ring holds each relative minor. */
export const CIRCLE_MAJOR = ["C", "G", "D", "A", "E", "B", "F#", "Db", "Ab", "Eb", "Bb", "F"];
export const CIRCLE_MINOR = ["A", "E", "B", "F#", "C#", "G#", "D#", "Bb", "F", "C", "G", "D"];

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];
const MAJOR_FN: HarmonicFunction[] = ["tonic", "subdominant", "tonic", "subdominant", "dominant", "tonic", "dominant"];
const MINOR_FN: HarmonicFunction[] = ["tonic", "subdominant", "tonic", "subdominant", "dominant", "subdominant", "dominant"];

export function keySlug(tonic: string, mode: KeyMode) {
  return `${noteToSlug(tonic)}-${mode}`;
}

export function allKeys(): { tonic: string; mode: KeyMode }[] {
  return [...CIRCLE_MAJOR.map((t) => ({ tonic: t, mode: "major" as const })), ...CIRCLE_MINOR.map((t) => ({ tonic: t, mode: "minor" as const }))];
}

/** "g-major" → { tonic: "G", mode: "major" }, resolving enharmonics to the circle's spelling. */
export function parseKeySlug(slug: string): { tonic: string; mode: KeyMode; canonical: boolean } | null {
  const m = /^([a-g](?:-(?:sharp|flat))?)-(major|minor)$/.exec(slug);
  if (!m) return null;
  const mode = m[2] as KeyMode;
  const letter = m[1][0].toUpperCase() + (m[1].endsWith("sharp") ? "#" : m[1].endsWith("flat") ? "b" : "");
  const list = mode === "major" ? CIRCLE_MAJOR : CIRCLE_MINOR;
  const tonic = list.find((t) => chroma(t) === chroma(letter));
  if (!tonic) return null;
  return { tonic, mode, canonical: tonic === letter };
}

function triadQuality(intervals: number[]): string {
  const [a, b] = intervals;
  if (a === 4 && b === 7) return "M";
  if (a === 3 && b === 7) return "m";
  if (a === 3 && b === 6) return "dim";
  if (a === 4 && b === 8) return "aug";
  return "M";
}

function seventhQuality(triad: string, sev: number): string {
  if (triad === "M") return sev === 11 ? "maj7" : "7";
  if (triad === "m") return sev === 10 ? "m7" : "m7";
  if (triad === "dim") return sev === 9 ? "dim7" : "m7b5";
  return "maj7";
}

export function getKey(tonic: string, mode: KeyMode): KeyInfo {
  const scale = Scale.get(`${tonic} ${mode === "major" ? "major" : "minor"}`).notes;
  const cs = scale.map(chroma);
  const fns = mode === "major" ? MAJOR_FN : MINOR_FN;
  const chords: DiatonicChord[] = scale.map((root, i) => {
    const at = (k: number) => (cs[(i + k) % 7] - cs[i] + 12) % 12;
    const t = triadQuality([at(2), at(4)]);
    const s = seventhQuality(t, at(6));
    const base = ROMAN[i];
    const numeral = t === "m" || t === "dim" ? base.toLowerCase() + (t === "dim" ? "°" : "") : base + (t === "aug" ? "+" : "");
    const numeral7 =
      s === "maj7" ? `${base}maj7` : s === "7" ? `${base}7` : s === "m7" ? `${base.toLowerCase()}7` : s === "m7b5" ? `${base.toLowerCase()}ø7` : `${base.toLowerCase()}°7`;
    return { degree: i, root, triad: QUALITY_BY_TYPE[t], seventh: QUALITY_BY_TYPE[s], numeral, numeral7, fn: fns[i] };
  });
  // Minor keys borrow a major V (and V7) from harmonic minor: it's what makes V–i resolve.
  if (mode === "minor") {
    chords.push({ degree: 7, root: scale[4], triad: QUALITY_BY_TYPE.M, seventh: QUALITY_BY_TYPE["7"], numeral: "V", numeral7: "V7", fn: "dominant", borrowed: true });
  }
  const accChar = scale.some((n) => n.includes("#")) ? "#" : "b";
  const accidentals = scale.filter((n) => n.includes(accChar === "#" ? "#" : "b") && n.length > 1).length;
  const signature =
    accidentals === 0 ? "No sharps or flats" : `${accidentals} ${accChar === "#" ? (accidentals === 1 ? "sharp" : "sharps") : accidentals === 1 ? "flat" : "flats"}`;
  const relIdx = mode === "major" ? 5 : 2;
  const relMode: KeyMode = mode === "major" ? "minor" : "major";
  const relList = relMode === "major" ? CIRCLE_MAJOR : CIRCLE_MINOR;
  const relTonic = relList.find((t) => chroma(t) === chroma(scale[relIdx])) ?? scale[relIdx];
  return {
    slug: keySlug(tonic, mode),
    tonic,
    mode,
    name: `${pretty(tonic)} ${mode}`,
    signature,
    accidentals,
    relative: { tonic: relTonic, mode: relMode, slug: keySlug(relTonic, relMode), name: `${pretty(relTonic)} ${relMode}` },
    scale,
    chords,
  };
}

/** Neighbours on the circle (one fifth either side), in the same mode. */
export function neighbours(tonic: string, mode: KeyMode): KeyInfo[] {
  const list = mode === "major" ? CIRCLE_MAJOR : CIRCLE_MINOR;
  const i = list.indexOf(tonic);
  return [list[(i + 11) % 12], list[(i + 1) % 12]].map((t) => getKey(t, mode));
}

export function chordName(c: DiatonicChord, sevenths: boolean) {
  return chordLabel(c, sevenths ? "seventh" : "triad");
}

export function qualityFor(c: DiatonicChord, mode: ChordMode): ChordQuality {
  return mode === "triad" ? c.triad : mode === "seventh" ? c.seventh : QUALITY_BY_TYPE["7"];
}

export function chordLabel(c: DiatonicChord, mode: ChordMode) {
  return pretty(c.root + qualityFor(c, mode).suffix);
}

export function numeralFor(c: DiatonicChord, mode: ChordMode) {
  if (mode === "triad") return c.numeral;
  if (mode === "seventh") return c.numeral7;
  return ROMAN[c.degree === 7 ? 4 : c.degree] + "7";
}

/**
 * Which keys contain a chord, with its numeral in each.
 * Triads and sevenths match the key's own chords (including minor's borrowed V).
 * Other colours (sus, add9, 6, 9, power) fit any key whose scale holds every note: Asus4 is Isus4 in A, Vsus4 in D.
 */
export function keysContaining(rootChroma: number, qualitySlug: string, chromas?: number[]): { key: KeyInfo; numeral: string }[] {
  const out: { key: KeyInfo; numeral: string }[] = [];
  const q = QUALITIES.find((x) => x.slug === qualitySlug);
  for (const { tonic, mode } of allKeys()) {
    const k = getKey(tonic, mode);
    let hit = false;
    for (const c of k.chords) {
      if (chroma(c.root) !== rootChroma) continue;
      if (c.triad.slug === qualitySlug) out.push({ key: k, numeral: c.numeral });
      else if (c.seventh.slug === qualitySlug) out.push({ key: k, numeral: c.numeral7 });
      else continue;
      hit = true;
      break;
    }
    if (hit || !chromas || !q || q.group === "Triads" || q.group === "Sevenths") continue;
    const set = new Set(k.scale.map(chroma));
    const deg = k.scale.findIndex((n) => chroma(n) === rootChroma);
    if (deg < 0 || !chromas.every((c) => set.has(c))) continue;
    const minorish = q.suffix.startsWith("m") && !q.suffix.startsWith("maj");
    out.push({ key: k, numeral: minorish ? ROMAN[deg].toLowerCase() + q.suffix.slice(1) : ROMAN[deg] + q.suffix });
  }
  return out;
}

/** A capo shortcut for awkward keys: play familiar open shapes higher up. */
export function capoSuggestion(tonic: string, mode: KeyMode): string | null {
  const open = mode === "major" ? ["C", "G", "D", "A", "E"] : ["A", "E", "D"];
  const c = chroma(tonic);
  if (open.some((o) => chroma(o) === c)) return null; // already an open-chord key
  for (let capo = 1; capo <= 4; capo++) {
    const shape = open.find((o) => (chroma(o) + capo) % 12 === c);
    if (shape) return `Play ${pretty(shape)}${mode === "minor" ? "m" : ""} shapes with a capo on fret ${capo}`;
  }
  return null;
}
