"use client";

import { Fretboard } from "@/components/fretboard/Fretboard";
import { useSettings, useTuning } from "@/lib/store/settings";
import { tuningLabel } from "@/lib/guitar/tunings";
import { SHARP_NAMES } from "@/lib/theory/notes";

/** The hero neck: every open string, ready to pluck. */
export function HomeNeck() {
  const tuning = useTuning();
  const capo = useSettings((s) => s.capo);
  const dots = tuning.midi.map((m, s) => ({
    string: s,
    fret: capo,
    label: SHARP_NAMES[(m + capo) % 12].replace("#", "♯"),
    tone: "open" as const,
  }));
  return (
    <section aria-label="Playable fretboard" className="pb-4 pt-2">
      <Fretboard dots={dots} frets={15} height={210} ariaLabel="Guitar neck with the six open strings" />
      <div className="mt-2.5 flex flex-wrap justify-between gap-4 font-mono text-xs text-muted">
        <span>
          {tuning.name} tuning · {tuningLabel(tuning)} · Steel-string acoustic
        </span>
        <span>Tap a note to hear it</span>
      </div>
    </section>
  );
}
