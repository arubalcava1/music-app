import { describe, expect, it } from "vitest";
import { STANDARD, TUNING_BY_ID } from "./tunings";
import { assignFingers, generateVoicings, tabString } from "./voicings";
import { scalePositions } from "./positions";

const A_MAJOR = [9, 1, 4];

describe("voicings", () => {
  it("puts the curated open A first in standard tuning", () => {
    const v = generateVoicings(A_MAJOR, 9, STANDARD.midi, { standardTuning: true, qualitySlug: "major" });
    expect(tabString(v[0].frets)).toBe("x02220");
    expect(v[0].label).toBe("Open position");
  });

  it("finds the E-shape barre at the 5th fret", () => {
    const v = generateVoicings(A_MAJOR, 9, STANDARD.midi);
    expect(v.map((x) => x.frets.join(","))).toContain("5,7,7,6,5,5");
  });

  it("only returns playable shapes with the root in the bass", () => {
    for (const tuning of Object.values(TUNING_BY_ID)) {
      const v = generateVoicings([0, 3, 7, 10], 0, tuning.midi);
      expect(v.length).toBeGreaterThan(0);
      for (const x of v) {
        const fretted = x.frets.filter((f) => f > 0);
        expect(Math.max(...fretted) - Math.min(...fretted)).toBeLessThanOrEqual(3);
        expect(Math.max(...x.fingers)).toBeLessThanOrEqual(4);
        const bass = x.frets.findIndex((f) => f >= 0);
        expect((tuning.midi[bass] + x.frets[bass]) % 12).toBe(0);
      }
    }
  });

  it("respects a capo", () => {
    const v = generateVoicings(A_MAJOR, 9, STANDARD.midi, { capo: 2 });
    for (const x of v) for (const f of x.frets) if (f >= 0) expect(f).toBeGreaterThanOrEqual(2);
  });

  it("assigns a barre and fingers for an E-shape", () => {
    const { fingers, barre } = assignFingers([5, 7, 7, 6, 5, 5]);
    expect(barre).toEqual({ fret: 5, from: 0, to: 5 });
    expect(fingers).toEqual([1, 3, 4, 2, 1, 1]);
  });
});

describe("scale positions", () => {
  it("builds the five A minor pentatonic boxes starting at the 5th fret", () => {
    const p = scalePositions([9, 0, 2, 4, 7], 9, STANDARD.midi);
    expect(p).toHaveLength(5);
    expect(p[0].frets).toEqual([[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]]);
    expect(p[1].lowFret).toBeGreaterThan(p[0].lowFret);
  });

  it("builds seven three-note-per-string positions for a major scale", () => {
    const p = scalePositions([0, 2, 4, 5, 7, 9, 11], 0, STANDARD.midi);
    expect(p).toHaveLength(7);
    for (const pos of p) for (const row of pos.frets) expect(row).toHaveLength(3);
  });
});

describe("voicing sanity", () => {
  it("never mixes open strings with high frets", () => {
    for (const [ch, root] of [[[9, 1, 4], 9], [[4, 8, 11], 4], [[7, 11, 2], 7], [[0, 4, 7], 0]] as [number[], number][]) {
      for (const v of generateVoicings(ch, root, STANDARD.midi)) {
        if (v.frets.includes(0)) expect(Math.max(...v.frets)).toBeLessThanOrEqual(4);
      }
    }
  });
});
