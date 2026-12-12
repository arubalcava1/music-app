import type { KeyMode } from "./keys";

export type Progression = {
  id: string;
  name: string;
  mood: string;
  mode: KeyMode;
  /** scale degrees, 0-based; 7 = the major V borrowed from harmonic minor (minor keys) */
  degrees: number[];
  note: string;
  /** play every chord as a dominant 7th (the blues sound) */
  dominant?: boolean;
};

export const PROGRESSIONS: Progression[] = [
  { id: "axis", name: "The four-chord song", mood: "Anthemic", mode: "major", degrees: [0, 4, 5, 3], note: "Behind a huge share of modern pop. Bright, lifting, endlessly reusable." },
  { id: "sensitive", name: "Sensitive female", mood: "Melancholy", mode: "major", degrees: [5, 3, 0, 4], note: "The same four chords starting on vi. Instantly bittersweet." },
  { id: "doo-wop", name: "’50s progression", mood: "Nostalgic", mode: "major", degrees: [0, 5, 3, 4], note: "Doo-wop, ballads, every slow dance ever." },
  { id: "ii-v-i", name: "ii–V–I", mood: "Jazz turnaround", mode: "major", degrees: [1, 4, 0, 0], note: "The backbone of jazz. Try it with sevenths switched on." },
  { id: "rock", name: "Three-chord rock", mood: "Driving", mode: "major", degrees: [0, 3, 4, 3], note: "I, IV and V. All you need for a lot of rock and roll." },
  { id: "turnaround", name: "I–IV–ii–V turnaround", mood: "Hopeful", mode: "major", degrees: [0, 3, 1, 4], note: "Steps away from home and lands on V, so every loop pulls straight back to I." },
  { id: "canon", name: "Canon", mood: "Grand", mode: "major", degrees: [0, 4, 5, 2, 3, 0, 3, 4], note: "Pachelbel’s eight-chord loop. Endlessly borrowed." },
  { id: "blues", name: "Twelve-bar blues", mood: "Bluesy", mode: "major", degrees: [0, 0, 0, 0, 3, 3, 0, 0, 4, 3, 0, 4], note: "Twelve bars of I, IV and V, each played as a dominant 7th (I7 IV7 V7) for the classic sound.", dominant: true },
  { id: "epic", name: "Epic minor", mood: "Cinematic", mode: "minor", degrees: [0, 5, 2, 6], note: "i–VI–III–VII. Film scores and stadium choruses." },
  { id: "minor-cadence", name: "Minor cadence", mood: "Dark", mode: "minor", degrees: [0, 3, 7, 0], note: "i–iv–V–i. The V is borrowed from harmonic minor; its raised 7th is what pulls you home." },
  { id: "andalusian", name: "Andalusian cadence", mood: "Dramatic", mode: "minor", degrees: [0, 6, 5, 7], note: "i–VII–VI–V: a stepwise fall onto a major V borrowed from harmonic minor. Flamenco, “Hit the Road Jack”, “Runaway”." },
  { id: "aeolian-vamp", name: "Aeolian vamp", mood: "Brooding", mode: "minor", degrees: [0, 6, 5, 6], note: "i–VII–VI–VII. Rocks back and forth without ever settling." },
];

export function progressionsFor(mode: KeyMode) {
  return PROGRESSIONS.filter((p) => p.mode === mode);
}

/** Progression state <-> URL: "1-5-6-4" (1-based degrees). */
export function encodeDegrees(d: number[]) {
  return d.map((x) => x + 1).join("-");
}

export function decodeDegrees(s: string | null | undefined): number[] | null {
  if (!s) return null;
  const parts = s.split("-").map(Number);
  if (!parts.length || parts.some((n) => !Number.isInteger(n) || n < 1 || n > 8)) return null;
  return parts.slice(0, 16).map((n) => n - 1);
}
