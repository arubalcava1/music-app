/**
 * Scale positions ("boxes") built the way guitarists learn them:
 * start on a scale tone on the lowest string, then take N notes per string, moving up.
 * Pentatonic scales use 2 notes per string (the five classic boxes); seven-note scales use 3.
 */
export type ScalePosition = {
  index: number;
  /** fret numbers per string that belong to this position */
  frets: number[][];
  lowFret: number;
  highFret: number;
};

export function scalePositions(chromas: number[], rootChroma: number, openMidi: number[], capo = 0, maxFret = 17): ScalePosition[] {
  const n = chromas.length;

  // Six-note pentatonic supersets (the blues scale): learn the five pentatonic boxes,
  // then add the extra "blue" note wherever it falls inside each box.
  if (n === 6) {
    const rel = new Set(chromas.map((c) => (c - rootChroma + 12) % 12));
    const base = [[0, 3, 5, 7, 10], [0, 2, 4, 7, 9]].find((p) => p.every((x) => rel.has(x)));
    if (base) {
      const penta = base.map((x) => (x + rootChroma) % 12);
      const extra = chromas.filter((c) => !penta.includes(c));
      return scalePositions(penta, rootChroma, openMidi, capo, maxFret).map((p) => {
        const frets = p.frets.map((row, s) => {
          const add: number[] = [];
          for (let f = p.lowFret; f <= p.highFret; f++) if (extra.includes((openMidi[s] + f) % 12)) add.push(f);
          return [...row, ...add].sort((a, b) => a - b);
        });
        return { ...p, frets };
      });
    }
  }

  const perString = n <= 6 ? 2 : 3;
  const sortedFromRoot = [...chromas].sort((a, b) => ((a - rootChroma + 12) % 12) - ((b - rootChroma + 12) % 12));
  const positions: ScalePosition[] = [];

  sortedFromRoot.forEach((startChroma, degree) => {
    // first occurrence of this tone on the low string, at or above the capo
    let fret = ((startChroma - openMidi[0]) % 12 + 12) % 12;
    while (fret < capo) fret += 12;
    let pitch = openMidi[0] + fret;
    const frets: number[][] = [];
    let ok = true;
    let deg = degree;
    for (let s = 0; s < 6; s++) {
      const row: number[] = [];
      for (let k = 0; k < perString; k++) {
        const f = pitch - openMidi[s];
        if (f < capo) { ok = false; break; }
        row.push(f);
        // advance to the next scale tone
        const cur = sortedFromRoot[deg % n];
        const nxt = sortedFromRoot[(deg + 1) % n];
        pitch += (nxt - cur + 12) % 12 || 12;
        deg++;
      }
      if (!ok) break;
      frets.push(row);
    }
    if (!ok) return;
    let all = frets.flat();
    // shift down an octave if the whole box fits lower (keeps boxes in the playable zone)
    if (Math.min(...all) - 12 >= capo) {
      for (const row of frets) for (let i = 0; i < row.length; i++) row[i] -= 12;
      all = frets.flat();
    }
    if (Math.max(...all) > maxFret) {
      if (Math.min(...all) - 12 >= capo) {
        for (const row of frets) for (let i = 0; i < row.length; i++) row[i] -= 12;
        all = frets.flat();
      } else return;
    }
    positions.push({ index: 0, frets, lowFret: Math.min(...all), highFret: Math.max(...all) });
  });

  // Order positions up the neck, starting from the one that begins on the root.
  const rootFirst = positions[0];
  positions.sort((a, b) => a.lowFret - b.lowFret);
  const startAt = Math.max(0, positions.indexOf(rootFirst));
  const ordered = positions.slice(startAt).concat(positions.slice(0, startAt));
  return ordered.map((p, i) => ({ ...p, index: i + 1 }));
}
