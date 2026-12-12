/**
 * Regression tests for the independent theory audit (2026-12).
 * Each block pins a mistake that would teach learners a bad habit.
 */
import { describe, expect, it } from "vitest";
import { QUALITY_BY_SLUG, canonicalRoot, getChord, inversions } from "./chords";
import { SCALE_BY_SLUG, chordsThatFit, getScale, rootsFor } from "./scales";
import { capoSuggestion, chordLabel, getKey, keysContaining, numeralFor } from "./keys";
import { PROGRESSIONS } from "./progressions";
import { STANDARD, TUNING_BY_ID } from "../guitar/tunings";
import { assignFingers, bestVoicing, generateVoicings, tabString } from "../guitar/voicings";
import { scalePositions } from "../guitar/positions";
import { searchIndex } from "../search";
import { MODES } from "@/features/train/modes";

const shapes = (root: string, q: string, open = STANDARD.midi, std = true) => {
  const c = getChord(root, QUALITY_BY_SLUG[q]);
  return generateVoicings(c.chromas, c.rootChroma, open, { qualitySlug: q, standardTuning: std, limit: 6 });
};

describe("minor keys borrow a major V", () => {
  it("plays the Andalusian cadence as Am G F E", () => {
    const a = getKey("A", "minor");
    const p = PROGRESSIONS.find((x) => x.id === "andalusian")!;
    expect(p.degrees.map((d) => chordLabel(a.chords[d], "triad"))).toEqual(["Am", "G", "F", "E"]);
    expect(p.degrees.map((d) => numeralFor(a.chords[d], "triad"))).toEqual(["i", "VII", "VI", "V"]);
  });
  it("resolves the minor cadence through a major V", () => {
    const a = getKey("A", "minor");
    const p = PROGRESSIONS.find((x) => x.id === "minor-cadence")!;
    expect(p.degrees.map((d) => chordLabel(a.chords[d], "triad"))).toEqual(["Am", "Dm", "E", "Am"]);
  });
  it("lists E major as V of A minor", () => {
    expect(keysContaining(4, "major").map((k) => `${k.key.slug}:${k.numeral}`)).toContain("a-minor:V");
  });
});

describe("blues", () => {
  it("plays the twelve-bar as dominant sevenths", () => {
    const c = getKey("C", "major");
    const p = PROGRESSIONS.find((x) => x.id === "blues")!;
    expect(p.dominant).toBe(true);
    expect([...new Set(p.degrees.map((d) => chordLabel(c.chords[d], "dom")))]).toEqual(["C7", "F7", "G7"]);
    expect(numeralFor(c.chords[4], "dom")).toBe("V7");
  });
  it("builds blues positions as pentatonic boxes plus the ♭5", () => {
    const a = getScale("A", SCALE_BY_SLUG.blues);
    const p = scalePositions(a.chromas, a.rootChroma, STANDARD.midi);
    expect(p).toHaveLength(5);
    expect(p[0].frets).toEqual([[5, 8], [5, 6, 7], [5, 7], [5, 7, 8], [5, 8], [5, 8]]);
  });
});

describe("voicings people actually learn", () => {
  it("offers the standard power-chord shapes", () => {
    const c5 = shapes("C", "power").map((v) => v.frets.join(","));
    expect(c5).toContain("-1,3,5,5,-1,-1");
    expect(c5).toContain("8,10,10,-1,-1,-1");
    const drop = shapes("D", "power", TUNING_BY_ID["drop-d"].midi, false).map((v) => tabString(v.frets));
    expect(drop).toContain("000xxx");
  });
  it("prefers the barre shapes over open/fretted hybrids", () => {
    expect(tabString(bestVoicing(shapes("B", "minor"))!.frets)).toBe("x24432");
    expect(tabString(bestVoicing(shapes("B", "major"))!.frets)).toBe("x24442");
    expect(tabString(bestVoicing(shapes("Bb", "major"))!.frets)).toBe("x13331");
    for (const [r, q] of [["B", "minor"], ["B", "major"], ["Bb", "major"], ["F#", "minor-7"]])
      for (const v of shapes(r, q)) if (v.frets.includes(0)) expect(Math.max(...v.frets)).toBeLessThanOrEqual(3);
  });
  it("fingers barres and mini-barres like a teacher would", () => {
    expect(assignFingers([1, 3, 3, 1, 1, 1]).fingers).toEqual([1, 3, 4, 1, 1, 1]);
    expect(assignFingers([1, 3, 1, 1, 1, 1]).fingers).toEqual([1, 3, 1, 1, 1, 1]);
    expect(assignFingers([-1, -1, 3, 2, 1, 1])).toEqual({ fingers: [0, 0, 3, 2, 1, 1], barre: { fret: 1, from: 4, to: 5 } });
    expect(assignFingers([10, 10, 10, -1, -1, -1]).barre).toEqual({ fret: 10, from: 0, to: 2 });
    expect(assignFingers([-1, 3, 5, 5, -1, -1]).fingers).toEqual([0, 1, 3, 4, 0, 0]);
  });
});

describe("chord page copy", () => {
  it("counts a ninth as 14 frets, not 2", () => {
    const nine = getChord("A", QUALITY_BY_SLUG["dominant-9"]).tones.find((t) => t.interval === "9M")!;
    expect(nine.semitones).toBe(14);
  });
  it("only lists inversions for triads and seventh chords", () => {
    expect(inversions(getChord("C", QUALITY_BY_SLUG["dominant-9"]))).toEqual([]);
    expect(inversions(getChord("C", QUALITY_BY_SLUG.add9))).toEqual([]);
    expect(inversions(getChord("C", QUALITY_BY_SLUG.power))).toEqual([]);
    expect(inversions(getChord("C", QUALITY_BY_SLUG["dominant-7"]))).toHaveLength(4);
  });
  it("places sus, add and extended chords in keys", () => {
    const sus = getChord("A", QUALITY_BY_SLUG.sus4);
    const names = keysContaining(9, "sus4", sus.chromas).map((k) => `${k.key.slug}:${k.numeral}`);
    expect(names).not.toContain("e-major:IVsus4"); // E major has D♯, so Asus4 (A D E) doesn't fit
    expect(names).toEqual(expect.arrayContaining(["a-major:Isus4", "d-major:Vsus4", "g-major:IIsus4"]));
    const m6 = getChord("A", QUALITY_BY_SLUG["minor-6"]);
    expect(keysContaining(9, "minor-6", m6.chromas).map((k) => `${k.key.slug}:${k.numeral}`)).toContain("g-major:ii6");
  });
  it("gives no capo tip for keys with open chords", () => {
    expect(capoSuggestion("C", "major")).toBeNull();
    expect(capoSuggestion("G", "major")).toBeNull();
    expect(capoSuggestion("E", "minor")).toBeNull();
    expect(capoSuggestion("B", "major")).toBe("Play A shapes with a capo on fret 2");
  });
});

describe("spelling", () => {
  it("spells leading-tone and minor chords from sharps", () => {
    expect(canonicalRoot("Ab", QUALITY_BY_SLUG["half-diminished"])).toBe("G#");
    expect(getChord("G#", QUALITY_BY_SLUG["half-diminished"]).tones.map((t) => t.note)).toEqual(["G#", "B", "D", "F#"]);
    expect(canonicalRoot("Ab", QUALITY_BY_SLUG.minor)).toBe("G#");
    expect(canonicalRoot("Ab", QUALITY_BY_SLUG.major)).toBe("Ab");
    expect(canonicalRoot("Eb", QUALITY_BY_SLUG.diminished)).toBe("D#");
  });
  it("spells modes from their simplest parent key", () => {
    expect(rootsFor(SCALE_BY_SLUG.locrian)[3]).toBe("D#");
    expect(rootsFor(SCALE_BY_SLUG.phrygian)[3]).toBe("D#");
    expect(rootsFor(SCALE_BY_SLUG.lydian)[6]).toBe("Gb");
    expect(rootsFor(SCALE_BY_SLUG.major)[1]).toBe("Db");
    expect(rootsFor(SCALE_BY_SLUG["natural-minor"])[8]).toBe("G#");
  });
  it("includes the augmented and diminished-7 chords of harmonic minor", () => {
    const fits = chordsThatFit(getScale("A", SCALE_BY_SLUG["harmonic-minor"])).map((c) => c.root + c.quality.suffix);
    expect(fits).toContain("Caug");
    expect(fits).toContain("G#dim7");
  });
  it("keeps “am7” pointing at A minor 7 in search", () => {
    const hits = searchIndex().filter((i) => i.keywords.includes("am7"));
    expect(hits.map((h) => h.href)).toEqual(["/chords/a/minor-7"]);
  });
});

describe("ear training labels follow the tuning", () => {
  it("names DADGAD strings correctly", () => {
    const ctx = { open: TUNING_BY_ID.dadgad.midi, names: TUNING_BY_ID.dadgad.notes, capo: 0, direction: "up" as const, reference: false, anyOctave: false };
    const all = MODES.strings.levels(ctx)[2];
    expect(MODES.strings.answers(all, ctx).map((a) => a.label)).toEqual(["D", "A", "D", "G", "A", "d"]);
  });
  it("keeps E A D G B e in standard", () => {
    const ctx = { open: STANDARD.midi, names: STANDARD.notes, capo: 0, direction: "up" as const, reference: false, anyOctave: false };
    expect(MODES.strings.answers(MODES.strings.levels(ctx)[2], ctx).map((a) => a.label)).toEqual(["E", "A", "D", "G", "B", "e"]);
  });
});

describe("A-shape barre", () => {
  it("covers the 4th fret with one finger", () => {
    expect(assignFingers([-1, 2, 4, 4, 4, 2]).fingers).toEqual([0, 1, 3, 3, 3, 1]);
  });
});
