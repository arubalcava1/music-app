import { describe, expect, it } from "vitest";
import { QUALITY_BY_SLUG, getChord, identifyQuality, inversions } from "./chords";
import { SCALE_BY_SLUG, chordsThatFit, getScale, scalesForChord } from "./scales";
import { capoSuggestion, getKey, keysContaining, parseKeySlug } from "./keys";
import { decodeDegrees, encodeDegrees } from "./progressions";
import { degreeLabel, pretty, resolveRoot, CHORD_ROOTS, slugToNote, noteToSlug } from "./notes";

describe("notes", () => {
  it("prettifies accidentals but leaves B alone", () => {
    expect(pretty("Bb")).toBe("B♭");
    expect(pretty("C#m7")).toBe("C♯m7");
    expect(pretty("B")).toBe("B");
    expect(pretty("Ebb")).toBe("E𝄫");
  });
  it("round-trips slugs and resolves enharmonics", () => {
    expect(noteToSlug("C#")).toBe("c-sharp");
    expect(slugToNote("b-flat")).toBe("Bb");
    expect(resolveRoot("d-flat", CHORD_ROOTS)).toEqual({ note: "C#", canonical: false });
    expect(resolveRoot("a", CHORD_ROOTS)).toEqual({ note: "A", canonical: true });
    expect(resolveRoot("h", CHORD_ROOTS)).toBeNull();
  });
  it("labels degrees", () => {
    expect(degreeLabel("3m")).toBe("♭3");
    expect(degreeLabel("5d")).toBe("♭5");
    expect(degreeLabel("7M")).toBe("7");
    expect(degreeLabel("9M")).toBe("9");
  });
});

describe("chords", () => {
  it("builds A major as A C# E", () => {
    const c = getChord("A", QUALITY_BY_SLUG.major);
    expect(c.tones.map((t) => t.note)).toEqual(["A", "C#", "E"]);
    expect(c.tones.map((t) => t.role)).toEqual(["root", "third", "fifth"]);
    expect(c.displaySymbol).toBe("A");
  });
  it("builds A minor 7 with a flat seventh", () => {
    const c = getChord("A", QUALITY_BY_SLUG["minor-7"]);
    expect(c.tones.map((t) => t.note)).toEqual(["A", "C", "E", "G"]);
    expect(c.tones.map((t) => t.degree)).toEqual(["1", "♭3", "5", "♭7"]);
  });
  it("lists inversions", () => {
    const inv = inversions(getChord("A", QUALITY_BY_SLUG.major));
    expect(inv.map((i) => i.name)).toEqual(["A", "A/C♯", "A/E"]);
  });
  it("identifies qualities from pitch sets", () => {
    expect(identifyQuality(9, [9, 0, 4])?.slug).toBe("minor");
    expect(identifyQuality(7, [7, 11, 2, 5])?.slug).toBe("dominant-7");
  });
});

describe("scales", () => {
  it("spells A minor pentatonic", () => {
    expect(getScale("A", SCALE_BY_SLUG["minor-pentatonic"]).tones.map((t) => t.note)).toEqual(["A", "C", "D", "E", "G"]);
  });
  it("finds the modes that fit A major", () => {
    const fits = scalesForChord("A", getChord("A", QUALITY_BY_SLUG.major).chromas).map((s) => s.type.slug);
    expect(fits).toEqual(expect.arrayContaining(["major", "major-pentatonic", "lydian", "mixolydian"]));
    expect(fits).not.toContain("natural-minor");
  });
  it("harmonises C major with sevenths", () => {
    const fits = chordsThatFit(getScale("C", SCALE_BY_SLUG.major)).map((c) => c.root + c.quality.suffix);
    expect(fits).toEqual(["Cmaj7", "Dm7", "Em7", "Fmaj7", "G7", "Am7", "Bm7♭5"]);
  });
});

describe("keys", () => {
  it("builds G major's diatonic chords", () => {
    const k = getKey("G", "major");
    expect(k.chords.map((c) => c.root + c.triad.suffix)).toEqual(["G", "Am", "Bm", "C", "D", "Em", "F#dim"]);
    expect(k.chords.map((c) => c.numeral)).toEqual(["I", "ii", "iii", "IV", "V", "vi", "vii°"]);
    expect(k.chords[4].numeral7).toBe("V7");
    expect(k.signature).toBe("1 sharp");
    expect(k.relative.slug).toBe("e-minor");
  });
  it("builds E minor's chords", () => {
    const k = getKey("E", "minor");
    expect(k.chords.map((c) => c.numeral)).toEqual(["i", "ii°", "III", "iv", "v", "VI", "VII", "V"]);
    expect(k.chords[7]).toMatchObject({ root: "B", borrowed: true, numeral7: "V7" });
  });
  it("parses and canonicalises key slugs", () => {
    expect(parseKeySlug("g-major")).toEqual({ tonic: "G", mode: "major", canonical: true });
    expect(parseKeySlug("c-sharp-major")).toEqual({ tonic: "Db", mode: "major", canonical: false });
    expect(parseKeySlug("nope")).toBeNull();
  });
  it("finds the keys that contain A major", () => {
    const names = keysContaining(9, "major").map((k) => `${k.key.slug}:${k.numeral}`);
    expect(names).toEqual(expect.arrayContaining(["a-major:I", "d-major:V", "e-major:IV", "f#-minor:III".replace("f#", "f-sharp"), "c-sharp-minor:VI"]));
  });
  it("suggests a capo for B major", () => {
    expect(capoSuggestion("B", "major")).toBe("Play A shapes with a capo on fret 2");
  });
  it("round-trips progressions through the URL", () => {
    expect(encodeDegrees([0, 4, 5, 3])).toBe("1-5-6-4");
    expect(decodeDegrees("1-5-6-4")).toEqual([0, 4, 5, 3]);
    expect(decodeDegrees("1-9")).toBeNull();
  });
});
