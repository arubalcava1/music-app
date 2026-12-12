import { Note } from "@tonaljs/tonal";

/** Pitch class names used when a note has no context to spell it from. */
export const SHARP_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
export const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

/** "C#" → "C♯", "Bb" → "B♭", "Ebb" → "E𝄫". Leaves the letter B alone. */
export function pretty(name: string): string {
  return name
    .replace(/##/g, "𝄪")
    .replace(/#/g, "♯")
    .replace(/([A-G])bb/g, "$1𝄫")
    .replace(/([A-G])b/g, "$1♭");
}

export function chroma(name: string): number {
  return Note.chroma(name) ?? 0;
}

/** "C#" → "c-sharp", "Bb" → "b-flat". */
export function noteToSlug(name: string): string {
  const letter = name[0].toLowerCase();
  const acc = name.slice(1);
  if (acc === "#") return `${letter}-sharp`;
  if (acc === "b") return `${letter}-flat`;
  return letter;
}

/** "c-sharp" → "C#"; returns null for anything that isn't a single-accidental note. */
export function slugToNote(slug: string): string | null {
  const m = /^([a-g])(?:-(sharp|flat))?$/.exec(slug.toLowerCase());
  if (!m) return null;
  return m[1].toUpperCase() + (m[2] === "sharp" ? "#" : m[2] === "flat" ? "b" : "");
}

/** Root spellings per context, so we say "E♭ major" and "G♯ minor" rather than "D♯ major" or "A♭ minor". */
export const CHORD_ROOTS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const MAJOR_ROOTS = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const MINOR_ROOTS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
/** Minor-family chords: G♯m (iii of E, vi of B) reads far better than A♭m with its C♭. */
export const MINOR_CHORD_ROOTS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
/** Diminished-family chords are usually leading-tone chords: D♯°, G♯ø7, A♯° — never E♭𝄫-style spellings. */
export const DIM_ROOTS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

/** Accidental weight of a spelled collection (double accidentals count twice). */
export function accidentalCount(notes: string[]): number {
  return notes.reduce((n, x) => n + (x.slice(1).match(/[#b]/g)?.length ?? 0), 0);
}

/**
 * Resolve a URL root slug against a list of canonical spellings.
 * Returns the canonical note and whether the slug was already canonical (else: redirect).
 */
export function resolveRoot(slug: string, roots: string[]): { note: string; canonical: boolean } | null {
  const n = slugToNote(slug);
  if (!n) return null;
  const c = chroma(n);
  const note = roots.find((r) => chroma(r) === c);
  if (!note) return null;
  return { note, canonical: note === n };
}

/** Interval name from tonal ("3m", "5d", "9M") → scale-degree label ("♭3", "♭5", "9"). */
export function degreeLabel(interval: string): string {
  const m = /^(\d+)([PMmdA]+)$/.exec(interval);
  if (!m) return interval;
  const num = Number(m[1]);
  const q = m[2];
  const perfect = [1, 4, 5, 8, 11, 12].includes(num);
  let acc = "";
  if (perfect) acc = q === "d" ? "♭" : q === "A" ? "♯" : q === "dd" ? "𝄫" : "";
  else acc = q === "m" ? "♭" : q === "d" ? "𝄫" : q === "A" ? "♯" : "";
  return acc + (num === 8 ? 8 : num);
}

export type ToneRole = "root" | "third" | "fifth" | "seventh" | "other";

/** What job a chord/scale tone does, which drives the interval colour system. */
export function roleOf(interval: string): ToneRole {
  const num = Number(/^\d+/.exec(interval)?.[0] ?? 0);
  const n = ((num - 1) % 7) + 1;
  if (n === 1) return "root";
  if (n === 3) return "third";
  if (n === 5) return "fifth";
  if (n === 7) return "seventh";
  return "other";
}

export const ROLE_NAMES: Record<ToneRole, string> = {
  root: "Root",
  third: "Third",
  fifth: "Fifth",
  seventh: "Seventh",
  other: "Colour tone",
};

/** Long name for an interval such as "3M" → "Major third". */
export function intervalName(interval: string): string {
  const names: Record<string, string> = {
    "1P": "Root", "2m": "Minor second", "2M": "Major second", "3m": "Minor third", "3M": "Major third",
    "4P": "Perfect fourth", "4A": "Augmented fourth", "5d": "Diminished fifth", "5P": "Perfect fifth",
    "5A": "Augmented fifth", "6m": "Minor sixth", "6M": "Major sixth", "7d": "Diminished seventh",
    "7m": "Minor seventh", "7M": "Major seventh", "8P": "Octave", "9M": "Major ninth", "9m": "Minor ninth",
    "11P": "Perfect eleventh", "13M": "Major thirteenth", "3d": "Diminished third", "2A": "Augmented second",
  };
  return names[interval] ?? interval;
}

/** Map chroma → spelled name from a list of spelled notes, falling back to sharps or flats. */
export function spellingMap(notes: string[], preferFlats = false): (c: number) => string {
  const map = new Map<number, string>();
  for (const n of notes) map.set(chroma(n), n);
  return (c: number) => map.get(((c % 12) + 12) % 12) ?? (preferFlats ? FLAT_NAMES : SHARP_NAMES)[((c % 12) + 12) % 12];
}

export function midiToName(midi: number, preferFlats = false): string {
  return (preferFlats ? FLAT_NAMES : SHARP_NAMES)[midi % 12] + (Math.floor(midi / 12) - 1);
}

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
