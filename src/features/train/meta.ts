/** Pure mode metadata, safe to import from server code (pages, sitemap). */
export type ModeId = "strings" | "notes" | "intervals" | "chords";
export const MODE_LIST: ModeId[] = ["strings", "notes", "intervals", "chords"];
export const MODE_META: Record<ModeId, { title: string; h1: string; blurb: string }> = {
  strings: { title: "Strings", h1: "Name the open string.", blurb: "Hear an open string and name it. The foundation for tuning by ear and finding notes fast." },
  notes: { title: "Notes on the neck", h1: "Find the note on the neck.", blurb: "Hear a note, then find it on the fretboard. Any place that sounds the same pitch counts." },
  intervals: { title: "Intervals", h1: "Hear the interval.", blurb: "Two notes, one distance. Intervals are how melodies and chords are built." },
  chords: { title: "Chord quality", h1: "Major or minor?", blurb: "Hear the colour of a chord. Start with major and minor, then add the rest." },
};
