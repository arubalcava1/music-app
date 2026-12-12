import { Chord, Scale } from "@tonaljs/tonal";
import { FLAT_NAMES, MAJOR_ROOTS, MINOR_ROOTS, SHARP_NAMES, accidentalCount, chroma, degreeLabel, intervalName, pretty, roleOf, type ToneRole } from "./notes";
import { QUALITIES, type ChordQuality } from "./chords";

export type ScaleGroup = "Essentials" | "Modes" | "Minor family";

export type ScaleType = {
  slug: string;
  /** tonal scale name */
  tonal: string;
  name: string;
  group: ScaleGroup;
  /** which root spellings read naturally for this scale */
  flavour: "major" | "minor";
  blurb: string;
  /** the degree that gives the scale its character (what to listen for) */
  colour: string;
  aliases: string[];
};

export const SCALES: ScaleType[] = [
  { slug: "major", tonal: "major", name: "major", group: "Essentials", flavour: "major", blurb: "The bright, settled scale most melodies are measured against.", colour: "7", aliases: ["ionian", "major scale"] },
  { slug: "natural-minor", tonal: "minor", name: "natural minor", group: "Essentials", flavour: "minor", blurb: "The relative of the major scale: same notes, darker centre.", colour: "♭6", aliases: ["minor", "aeolian", "natural minor"] },
  { slug: "major-pentatonic", tonal: "major pentatonic", name: "major pentatonic", group: "Essentials", flavour: "major", blurb: "Five notes with no half steps. Hard to play a wrong note.", colour: "6", aliases: ["major pent", "pentatonic major"] },
  { slug: "minor-pentatonic", tonal: "minor pentatonic", name: "minor pentatonic", group: "Essentials", flavour: "minor", blurb: "The five notes behind most rock and blues solos.", colour: "♭3", aliases: ["minor pent", "pentatonic", "pentatonic minor"] },
  { slug: "blues", tonal: "blues", name: "blues", group: "Essentials", flavour: "minor", blurb: "Minor pentatonic plus the ♭5, the note that makes it bend.", colour: "♭5", aliases: ["blues scale", "minor blues"] },
  { slug: "dorian", tonal: "dorian", name: "Dorian", group: "Modes", flavour: "minor", blurb: "Minor with a raised sixth. Soulful rather than sad.", colour: "6", aliases: ["dorian mode"] },
  { slug: "phrygian", tonal: "phrygian", name: "Phrygian", group: "Modes", flavour: "minor", blurb: "Minor with a flat second. Tense, Spanish, metal.", colour: "♭2", aliases: ["phrygian mode"] },
  { slug: "lydian", tonal: "lydian", name: "Lydian", group: "Modes", flavour: "major", blurb: "Major with a raised fourth. Dreamy and floating.", colour: "♯4", aliases: ["lydian mode"] },
  { slug: "mixolydian", tonal: "mixolydian", name: "Mixolydian", group: "Modes", flavour: "major", blurb: "Major with a flat seventh. The sound of classic rock.", colour: "♭7", aliases: ["mixolydian mode", "dominant scale"] },
  { slug: "locrian", tonal: "locrian", name: "Locrian", group: "Modes", flavour: "minor", blurb: "Flat second and flat fifth. Unstable by design.", colour: "♭5", aliases: ["locrian mode"] },
  { slug: "harmonic-minor", tonal: "harmonic minor", name: "harmonic minor", group: "Minor family", flavour: "minor", blurb: "Natural minor with a raised seventh, for a strong pull home.", colour: "7", aliases: ["harmonic minor"] },
  { slug: "melodic-minor", tonal: "melodic minor", name: "melodic minor", group: "Minor family", flavour: "minor", blurb: "Minor third, major everything else. This is the jazz (ascending) form, used both ways.", colour: "6", aliases: ["melodic minor", "jazz minor"] },
];

export const SCALE_BY_SLUG = Object.fromEntries(SCALES.map((s) => [s.slug, s])) as Record<string, ScaleType>;

const rootCache = new Map<string, string[]>();

/**
 * Root spellings for a scale: for each pitch, the spelling whose scale needs the fewest accidentals
 * (D♯ Locrian, not E♭ Locrian with B𝄫; D♭ major, not C♯ major). Ties keep the familiar key-signature choice.
 */
export function rootsFor(scale: ScaleType): string[] {
  const hit = rootCache.get(scale.slug);
  if (hit) return hit;
  const defaults = scale.flavour === "major" ? MAJOR_ROOTS : MINOR_ROOTS;
  const roots = defaults.map((def, c) => {
    const candidates = [...new Set([def, SHARP_NAMES[c], FLAT_NAMES[c]])];
    const cost = (r: string) => accidentalCount(Scale.get(`${r} ${scale.tonal}`).notes);
    return candidates.reduce((best, r) => (cost(r) < cost(best) ? r : best), def);
  });
  rootCache.set(scale.slug, roots);
  return roots;
}

export type ScaleTone = { note: string; interval: string; degree: string; role: ToneRole; chroma: number; intervalName: string };

export type ScaleInfo = {
  root: string;
  type: ScaleType;
  title: string;
  tones: ScaleTone[];
  chromas: number[];
  rootChroma: number;
};

export function getScale(root: string, type: ScaleType): ScaleInfo {
  const s = Scale.get(`${root} ${type.tonal}`);
  const tones = s.notes.map((note, i) => ({
    note,
    interval: s.intervals[i],
    degree: degreeLabel(s.intervals[i]),
    role: roleOf(s.intervals[i]),
    chroma: chroma(note),
    intervalName: intervalName(s.intervals[i]),
  }));
  return {
    root,
    type,
    title: `${pretty(root)} ${type.name}`,
    tones,
    chromas: tones.map((t) => t.chroma),
    rootChroma: chroma(root),
  };
}

export function allScaleParams() {
  return SCALES.flatMap((type) => rootsFor(type).map((root) => ({ root, type })));
}

const FIT_TYPES = ["M", "m", "7", "maj7", "m7", "m7b5", "dim7", "dim", "aug", "sus2", "sus4", "6", "m6"];

/** Chords whose every note is inside the scale, one per scale degree (the most useful quality first). */
export function chordsThatFit(scale: ScaleInfo): { root: string; quality: ChordQuality; degree: string }[] {
  const set = new Set(scale.chromas);
  const out: { root: string; quality: ChordQuality; degree: string }[] = [];
  for (const tone of scale.tones) {
    const fits = FIT_TYPES.map((t) => QUALITIES.find((q) => q.type === t)!).filter((q) =>
      Chord.getChord(q.type, tone.note).notes.every((n) => set.has(chroma(n))),
    );
    // Prefer sevenths for 7-note scales, triads otherwise.
    const prefer = scale.tones.length >= 7 ? ["maj7", "m7", "7", "m7b5", "dim7", "M", "m", "dim", "aug"] : ["m7", "M", "m", "7", "sus2", "sus4", "6"];
    fits.sort((a, b) => idx(prefer, a.type) - idx(prefer, b.type));
    if (fits[0]) out.push({ root: tone.note, quality: fits[0], degree: tone.degree });
  }
  return out;
}

function idx(list: string[], v: string) {
  const i = list.indexOf(v);
  return i < 0 ? 99 : i;
}

/** Scales on the same root that contain every note of a chord. */
export function scalesForChord(rootNote: string, chromas: number[]): { root: string; type: ScaleType }[] {
  const out: { root: string; type: ScaleType }[] = [];
  for (const type of SCALES) {
    const roots = rootsFor(type);
    const root = roots.find((r) => chroma(r) === chroma(rootNote));
    if (!root) continue;
    const s = getScale(root, type);
    const set = new Set(s.chromas);
    if (chromas.every((c) => set.has(c))) out.push({ root, type });
  }
  // Seven-note scales first: pentatonic/blues are subsets, rarely the best suggestion for a chord.
  return out.sort((a, b) => Number(getScale(a.root, a.type).tones.length < 7) - Number(getScale(b.root, b.type).tones.length < 7));
}

/** Related scales for a scale page: relative, parent, and close variants on the same root. */
export function relatedScales(info: ScaleInfo): { root: string; type: ScaleType; note: string }[] {
  const out: { root: string; type: ScaleType; note: string }[] = [];
  const set = new Set(info.chromas);
  for (const type of SCALES) {
    if (type.slug === info.type.slug) continue;
    // Same notes, different home (relative scales).
    for (const root of rootsFor(type)) {
      if (chroma(root) === info.rootChroma) continue;
      const s = getScale(root, type);
      if (s.chromas.length === info.chromas.length && s.chromas.every((c) => set.has(c))) {
        out.push({ root, type, note: `Same notes, home on ${pretty(root)}` });
      }
    }
  }
  for (const type of SCALES) {
    if (type.slug === info.type.slug) continue;
    const root = rootsFor(type).find((r) => chroma(r) === info.rootChroma);
    if (!root) continue;
    const s = getScale(root, type);
    const sset = new Set(s.chromas);
    const added = s.tones.filter((t) => !set.has(t.chroma));
    const removed = info.tones.filter((t) => !sset.has(t.chroma));
    if (added.length + removed.length <= 2 && added.length + removed.length > 0) {
      const parts = [];
      if (added.length) parts.push(`adds ${added.map((t) => t.degree).join(" and ")}`);
      if (removed.length) parts.push(`drops ${removed.map((t) => t.degree).join(" and ")}`);
      out.push({ root, type, note: capitalise(parts.join(", ")) });
    }
  }
  return out.slice(0, 6);
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
