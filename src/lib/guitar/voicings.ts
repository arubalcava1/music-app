import { ordinal } from "../theory/notes";

export type Voicing = {
  /** fret per string, low → high; -1 = muted. Absolute frets (capo included). */
  frets: number[];
  /** finger per string: 0 = open/muted, 1–4 = index…pinky */
  fingers: number[];
  barre: { fret: number; from: number; to: number } | null;
  label: string;
  detail: string;
  curated?: boolean;
  /** ranking used by bestVoicing(); curated shapes are Infinity */
  score: number;
};

const STRING_NAMES = ["6th", "5th", "4th", "3rd", "2nd", "1st"];

/**
 * Hand-picked shapes for the chords people learn first (standard tuning, no capo).
 * Keyed by "<root chroma>:<quality slug>". These always come first on a chord page.
 */
const CURATED: Record<string, number[][]> = {
  "0:major": [[-1, 3, 2, 0, 1, 0]],
  "2:major": [[-1, -1, 0, 2, 3, 2]],
  "4:major": [[0, 2, 2, 1, 0, 0]],
  "7:major": [[3, 2, 0, 0, 0, 3], [3, 2, 0, 0, 3, 3]],
  "9:major": [[-1, 0, 2, 2, 2, 0]],
  "2:minor": [[-1, -1, 0, 2, 3, 1]],
  "4:minor": [[0, 2, 2, 0, 0, 0]],
  "9:minor": [[-1, 0, 2, 2, 1, 0]],
  "0:dominant-7": [[-1, 3, 2, 3, 1, 0]],
  "2:dominant-7": [[-1, -1, 0, 2, 1, 2]],
  "4:dominant-7": [[0, 2, 0, 1, 0, 0]],
  "7:dominant-7": [[3, 2, 0, 0, 0, 1]],
  "9:dominant-7": [[-1, 0, 2, 0, 2, 0]],
  "11:dominant-7": [[-1, 2, 1, 2, 0, 2]],
  "0:major-7": [[-1, 3, 2, 0, 0, 0]],
  "2:major-7": [[-1, -1, 0, 2, 2, 2]],
  "4:major-7": [[0, 2, 1, 1, 0, 0]],
  "5:major-7": [[-1, -1, 3, 2, 1, 0]],
  "7:major-7": [[3, 2, 0, 0, 0, 2]],
  "9:major-7": [[-1, 0, 2, 1, 2, 0]],
  "2:minor-7": [[-1, -1, 0, 2, 1, 1]],
  "4:minor-7": [[0, 2, 0, 0, 0, 0], [0, 2, 2, 0, 3, 0]],
  "9:minor-7": [[-1, 0, 2, 0, 1, 0]],
  "2:sus2": [[-1, -1, 0, 2, 3, 0]],
  "9:sus2": [[-1, 0, 2, 2, 0, 0]],
  "0:sus4": [[-1, 3, 3, 0, 1, 1]],
  "2:sus4": [[-1, -1, 0, 2, 3, 3]],
  "4:sus4": [[0, 2, 2, 2, 0, 0]],
  "9:sus4": [[-1, 0, 2, 2, 3, 0]],
  "0:add9": [[-1, 3, 2, 0, 3, 0]],
  "7:add9": [[3, 0, 0, 2, 0, 3]],
  "9:add9": [[-1, 0, 2, 4, 2, 0]],
  "4:add9": [[0, 2, 4, 1, 0, 0]],
  "5:sus2": [[-1, -1, 3, 0, 1, 1]],
};

/**
 * Finger assignment the way teachers write it:
 * - full barre with the index when more than four notes are fretted;
 * - one-finger barre when every fretted note sits on one fret (drop-D power chords);
 * - mini-barre across the top strings (F as xx3211);
 * - otherwise each finger follows its fret distance from the lowest fret (index 1 fret, middle the next…).
 */
export function assignFingers(frets: number[], capo = 0): { fingers: number[]; barre: Voicing["barre"] } {
  const fingers = frets.map(() => 0);
  const fretted = frets.map((f, s) => ({ f, s })).filter((x) => x.f > capo);
  if (!fretted.length) return { fingers, barre: null };
  const minF = Math.min(...fretted.map((x) => x.f));
  const atMin = fretted.filter((x) => x.f === minF);
  const hasOpen = frets.some((f) => f === capo);
  const from = atMin[0].s;
  const to = atMin[atMin.length - 1].s;
  const topFretted = fretted[fretted.length - 1].s;
  const clear = frets.slice(from, to + 1).every((f) => f >= minF);
  const contiguous = atMin.length === to - from + 1;
  let barre: Voicing["barre"] = null;
  if (atMin.length >= 2 && clear) {
    if (fretted.length > 4) barre = { fret: minF, from, to };
    else if (!hasOpen && atMin.length === fretted.length) barre = { fret: minF, from, to };
    else if (contiguous && to === topFretted && fretted.length >= 4) barre = { fret: minF, from, to };
  }
  if (barre) atMin.forEach((x) => (fingers[x.s] = 1));
  const rest = (barre ? fretted.filter((x) => x.f !== minF) : fretted).sort((a, b) => a.f - b.f || a.s - b.s);
  // Too many notes for four fingers? Adjacent strings on one fret share a finger
  // (the ring-finger barre of the A-shape: x24442 → 1 3 3 3).
  const place = (share: boolean) => {
    const groups: { f: number; s: number }[][] = [];
    for (const x of rest) {
      const g = groups[groups.length - 1];
      const last = g?.[g.length - 1];
      if (share && last && last.f === x.f && x.s === last.s + 1) g.push(x);
      else groups.push([x]);
    }
    let next = barre ? 2 : 1;
    for (const g of groups) {
      const finger = Math.max(next, 1 + g[0].f - minF);
      g.forEach((x) => (fingers[x.s] = finger));
      next = finger + 1;
    }
  };
  place(false);
  if (fingers.some((x) => x > 4)) place(true);
  return { fingers, barre };
}

function describe(frets: number[], rootChroma: number, openMidi: number[], capo: number): { label: string; detail: string } {
  const sounding = frets.map((f, s) => ({ f, s })).filter((x) => x.f >= 0);
  const fretted = sounding.filter((x) => x.f > capo);
  const minF = fretted.length ? Math.min(...fretted.map((x) => x.f)) : capo;
  const hasOpen = sounding.some((x) => x.f === capo);
  const bass = sounding[0];
  const bassString = bass ? STRING_NAMES[bass.s] : "";
  const rootBass = bass && (openMidi[bass.s] + bass.f) % 12 === rootChroma;
  // positions are named relative to the capo, like the chord diagram
  const label = hasOpen && minF - capo <= 3 ? "Open position" : `${ordinal(minF - capo)} fret`;
  const detail = rootBass ? `Root on the ${bassString} string` : `${bassString} string bass`;
  return { label, detail };
}

function finish(frets: number[], rootChroma: number, openMidi: number[], capo: number, score: number, curated = false): Voicing {
  const { fingers, barre } = assignFingers(frets, capo);
  return { frets, fingers, barre, ...describe(frets, rootChroma, openMidi, capo), curated, score };
}

export type GenerateOptions = {
  capo?: number;
  maxFret?: number;
  limit?: number;
  qualitySlug?: string;
  standardTuning?: boolean;
};

/**
 * Find playable voicings for a chord on any tuning.
 * Searches 4-fret windows up the neck, scores each shape, and keeps the best one per neck region.
 * Results are ordered up the neck; use bestVoicing() for the single most useful shape.
 */
export function generateVoicings(chromas: number[], rootChroma: number, openMidi: number[], opts: GenerateOptions = {}): Voicing[] {
  const capo = opts.capo ?? 0;
  const maxFret = opts.maxFret ?? 15;
  const limit = opts.limit ?? 6;
  const set = new Set(chromas);
  const fifth = (rootChroma + 7) % 12;
  const power = chromas.length <= 2;
  // Big chords may leave out the fifth; everything else must be present.
  const required = chromas.length >= 4 ? chromas.filter((c) => c !== fifth) : chromas;
  const minSounding = power ? 2 : 4;

  type Cand = { frets: number[]; score: number; minF: number };
  const best = new Map<string, Cand>();

  for (let start = capo; start <= maxFret - 3; start++) {
    const lo = Math.max(start, capo + 1);
    const hi = start + 3;
    const options: number[][] = openMidi.map((open) => {
      const o: number[] = [-1];
      if (start - capo <= 3 && set.has((open + capo) % 12)) o.push(capo);
      for (let f = lo; f <= hi; f++) if (set.has((open + f) % 12)) o.push(f);
      return o;
    });

    const frets = new Array(6).fill(-1);
    const walk = (s: number) => {
      if (s === 6) {
        evaluate(frets.slice());
        return;
      }
      for (const f of options[s]) {
        frets[s] = f;
        walk(s + 1);
      }
    };

    const evaluate = (fr: number[]) => {
      const first = fr.findIndex((f) => f >= 0);
      if (first < 0 || first > 2) return;
      let last = 5;
      while (last >= 0 && fr[last] < 0) last--;
      if (!power && last < 4) return; // full chords: at most one high string muted
      for (let s = first; s <= last; s++) if (fr[s] < 0) return; // no interior mutes
      const sounding = last - first + 1;
      if (sounding < minSounding) return;
      if (power && sounding > 3) return; // power chords are 2–3 strings
      if ((openMidi[first] + fr[first]) % 12 !== rootChroma) return; // root in the bass
      const present = new Set(fr.flatMap((f, s) => (f >= 0 ? [(openMidi[s] + f) % 12] : []))); // muted strings add no note
      if (!required.every((c) => present.has(c))) return;
      const fretted = fr.map((f, s) => ({ f, s })).filter((x) => x.f > capo);
      const minF = fretted.length ? Math.min(...fretted.map((x) => x.f)) : capo;
      const maxF = fretted.length ? Math.max(...fretted.map((x) => x.f)) : capo;
      if (maxF - minF > 3) return;
      const opens = fr.filter((f) => f === capo).length;
      // open strings only belong with first-position shapes (no x20402-style hybrids)
      if (opens && maxF - capo > 3) return;
      const { fingers, barre } = assignFingers(fr, capo);
      if (fingers.some((x) => x > 4)) return;
      // an open string ringing between fretted notes is awkward outside the classic open shapes
      const interiorOpen = fretted.length > 0 && fr.some((f, s) => f === capo && s > fretted[0].s && s < fretted[fretted.length - 1].s);
      const strings = power
        ? sounding === 3 ? 26 : 20 // the 3-string shape is the one everyone learns
        : Math.min(sounding, chromas.length) * 10 + Math.max(0, sounding - chromas.length) * 2; // fuller is nicer, not at any cost
      const score =
        strings +
        opens - // a small nod to ringing open strings
        ((maxF - minF) * 2 + (maxF - minF >= 3 ? 1 : 0)) - // three-fret stretches are harder
        (minF - capo) * 0.7 + // lower on the neck is what people learn first
        (present.size === set.size ? 3 : 0) -
        (interiorOpen ? 5 : 0) -
        (fretted.length >= 5 && !barre ? 4 : 0); // five fretted notes without an index barre means cramped finger-sharing
      const key = fr.join(",");
      const prev = best.get(key);
      if (!prev || prev.score < score) best.set(key, { frets: fr, score, minF });
    };

    walk(0);
  }

  // Keep the strongest shape per neck region so results spread up the fretboard.
  const sorted = [...best.values()].sort((a, b) => b.score - a.score);
  const chosen: Cand[] = [];
  for (const c of sorted) {
    if (chosen.length >= limit) break;
    const crowded = chosen.some(
      (x) => Math.abs(x.minF - c.minF) < 2 && firstSounding(x.frets) === firstSounding(c.frets) && x.frets[firstSounding(x.frets)] === c.frets[firstSounding(c.frets)],
    );
    if (!crowded) chosen.push(c);
  }

  let result = chosen
    .sort((a, b) => a.minF - b.minF || firstSounding(a.frets) - firstSounding(b.frets))
    .map((c) => finish(c.frets, rootChroma, openMidi, capo, c.score));

  if (opts.standardTuning && capo === 0 && opts.qualitySlug) {
    const curated = (CURATED[`${rootChroma}:${opts.qualitySlug}`] ?? []).map((f) => finish(f, rootChroma, openMidi, capo, Infinity, true));
    const keys = new Set(curated.map((v) => v.frets.join(",")));
    result = [...curated, ...result.filter((v) => !keys.has(v.frets.join(",")))].slice(0, Math.max(limit, curated.length));
  }
  return result;
}

/** The single most useful shape: a hand-picked one if there is one, else the highest-scoring. */
export function bestVoicing(list: Voicing[]): Voicing | undefined {
  return list.reduce<Voicing | undefined>((b, v) => (!b || v.score > b.score ? v : b), undefined);
}

function firstSounding(fr: number[]) {
  return fr.findIndex((f) => f >= 0);
}

/** Tab relative to the capo (that's how tab is written for capo'd songs). */
export function tabString(frets: number[], capo = 0) {
  const rel = frets.map((f) => (f < 0 ? -1 : f - capo));
  return rel.map((f) => (f < 0 ? "x" : String(f))).join(rel.some((f) => f > 9) ? " " : "");
}

export function voicingMidi(frets: number[], openMidi: number[]) {
  return frets.map((f, s) => (f >= 0 ? openMidi[s] + f : null)).filter((m): m is number => m !== null);
}
