import { FLAT_NAMES, SHARP_NAMES, chroma, noteToSlug, pretty } from "./theory/notes";
import { QUALITIES, rootsForQuality } from "./theory/chords";
import { SCALES, rootsFor } from "./theory/scales";
import { allKeys, keySlug } from "./theory/keys";

export type SearchItem = { group: string; title: string; meta: string; href: string; keywords: string[] };

function spellings(note: string): string[] {
  const c = chroma(note);
  const names = new Set([note, SHARP_NAMES[c], FLAT_NAMES[c]]);
  const out: string[] = [];
  for (const n of names) {
    const l = n.toLowerCase();
    out.push(l, l.replace("#", " sharp").replace(/^([a-g])b$/, "$1 flat"));
  }
  return [...new Set(out)];
}

let cache: SearchItem[] | null = null;

/** Everything ⌘K can jump to, with the ways people actually type it ("am7", "dorian in d", "key of e"). */
export function searchIndex(): SearchItem[] {
  if (cache) return cache;
  const items: SearchItem[] = [];

  for (const q of QUALITIES) {
    for (const root of rootsForQuality(q)) {
      const sp = spellings(root);
      const kw = new Set<string>();
      for (const s of sp) {
        for (const a of q.aliases) kw.add(`${s}${a.toLowerCase()}`);
        kw.add(`${s} ${q.name}`);
        kw.add(`${s} ${q.name} chord`);
      }
      items.push({
        group: "Chords",
        title: `${pretty(root)} ${q.name}`,
        meta: pretty(root + q.suffix),
        href: `/chords/${noteToSlug(root)}/${q.slug}`,
        keywords: [...kw],
      });
    }
  }

  for (const type of SCALES) {
    for (const root of rootsFor(type)) {
      const kw = new Set<string>();
      for (const s of spellings(root)) {
        const names = [type.name.toLowerCase(), ...type.aliases];
        for (const n of names) {
          kw.add(`${s} ${n}`);
          kw.add(`${n} in ${s}`);
          kw.add(`${n} ${s}`);
        }
      }
      items.push({ group: "Scales", title: `${pretty(root)} ${type.name}`, meta: type.group, href: `/scales/${noteToSlug(root)}/${type.slug}`, keywords: [...kw] });
    }
  }

  for (const { tonic, mode } of allKeys()) {
    const kw = new Set<string>();
    for (const s of spellings(tonic)) {
      kw.add(`key of ${s}${mode === "minor" ? " minor" : ""}`);
      kw.add(`${s} ${mode} key`);
      kw.add(`${s}${mode === "minor" ? "m" : ""} key`);
      if (mode === "major") kw.add(`key of ${s} major`);
    }
    items.push({ group: "Keys", title: `Key of ${pretty(tonic)} ${mode}`, meta: "Chords & progressions", href: `/keys/${keySlug(tonic, mode)}`, keywords: [...kw] });
  }

  items.push(
    { group: "Train", title: "Name the open string", meta: "Ear training", href: "/train/strings", keywords: ["ear training", "strings", "train"] },
    { group: "Train", title: "Find the note on the neck", meta: "Ear training", href: "/train/notes", keywords: ["ear training", "notes", "fretboard"] },
    { group: "Train", title: "Hear the interval", meta: "Ear training", href: "/train/intervals", keywords: ["ear training", "intervals"] },
    { group: "Train", title: "Major or minor?", meta: "Ear training", href: "/train/chords", keywords: ["ear training", "chord quality", "chords"] },
    { group: "Pages", title: "Progression library", meta: "Songwriting", href: "/progressions", keywords: ["progressions", "songwriting", "write"] },
    { group: "Pages", title: "Circle of fifths", meta: "Keys", href: "/keys", keywords: ["circle of fifths", "keys"] },
  );
  cache = items;
  return items;
}
