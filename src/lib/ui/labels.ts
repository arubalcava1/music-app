import type { LabelMode } from "../store/settings";
import { pretty, type ToneRole } from "../theory/notes";

export type ToneLookup = {
  /** chroma → spelled note name */
  name: (c: number) => string;
  /** chroma → degree label ("♭3"), if the chroma is in the set */
  degree: (c: number) => string | undefined;
  /** chroma → role, if the chroma is in the set */
  role: (c: number) => ToneRole | undefined;
};

export function lookupFrom(tones: { chroma: number; note: string; degree: string; role: ToneRole }[], fallback: (c: number) => string): ToneLookup {
  const by = new Map(tones.map((t) => [t.chroma, t]));
  return {
    name: (c) => pretty(by.get(c)?.note ?? fallback(c)),
    degree: (c) => by.get(c)?.degree,
    role: (c) => by.get(c)?.role,
  };
}

const INTERVAL_SHORT: Record<string, string> = { "1": "R", "♭2": "m2", "2": "M2", "♭3": "m3", "3": "M3", "4": "P4", "♯4": "A4", "♭5": "d5", "5": "P5", "♯5": "A5", "♭6": "m6", "6": "M6", "𝄫7": "d7", "♭7": "m7", "7": "M7", "9": "9", "♭9": "♭9" };

export function labelFor(c: number, mode: LabelMode, lookup: ToneLookup): string {
  if (mode === "none") return "";
  if (mode === "names") return lookup.name(c);
  const d = lookup.degree(c);
  if (!d) return lookup.name(c);
  return mode === "degrees" ? d : INTERVAL_SHORT[d] ?? d;
}
