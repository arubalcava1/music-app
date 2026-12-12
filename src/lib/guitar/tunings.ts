import { Note } from "@tonaljs/tonal";
import { pretty } from "../theory/notes";

export type Tuning = {
  id: string;
  name: string;
  group: "Standard" | "Drop" | "Open" | "Modal";
  /** low string to high string */
  notes: string[];
  midi: number[];
};

function t(id: string, name: string, group: Tuning["group"], notes: string[]): Tuning {
  return { id, name, group, notes, midi: notes.map((n) => Note.midi(n)!) };
}

export const TUNINGS: Tuning[] = [
  t("standard", "Standard", "Standard", ["E2", "A2", "D3", "G3", "B3", "E4"]),
  t("half-step-down", "Half-step down", "Standard", ["Eb2", "Ab2", "Db3", "Gb3", "Bb3", "Eb4"]),
  t("drop-d", "Drop D", "Drop", ["D2", "A2", "D3", "G3", "B3", "E4"]),
  t("dadgad", "DADGAD", "Modal", ["D2", "A2", "D3", "G3", "A3", "D4"]),
  t("open-g", "Open G", "Open", ["D2", "G2", "D3", "G3", "B3", "D4"]),
  t("open-d", "Open D", "Open", ["D2", "A2", "D3", "F#3", "A3", "D4"]),
];

export const TUNING_BY_ID = Object.fromEntries(TUNINGS.map((x) => [x.id, x])) as Record<string, Tuning>;
export const STANDARD = TUNING_BY_ID.standard;

export function tuningLabel(tuning: Tuning) {
  return tuning.notes.map((n) => pretty(n.replace(/\d/, ""))).join(" ");
}

/** Strings are numbered the guitarist's way: 6 = lowest, 1 = highest. Index 0 here = string 6. */
export function stringNumber(index: number) {
  return 6 - index;
}
