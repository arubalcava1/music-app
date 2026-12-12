"use client";

import { useState } from "react";
import { Fretboard } from "@/components/fretboard/Fretboard";
import { useSettings, useTuning } from "@/lib/store/settings";
import { tuningLabel } from "@/lib/guitar/tunings";
import { SHARP_NAMES, pretty } from "@/lib/theory/notes";

/** The hero neck: strums itself on arrival, and every string is playable anywhere along its length. */
export function HomeNeck() {
  const tuning = useTuning();
  const capo = useSettings((s) => s.capo);
  const [hinted, setHinted] = useState(false);
  const dots = tuning.midi.map((m, s) => ({
    string: s,
    fret: capo,
    label: pretty(SHARP_NAMES[(m + capo) % 12]),
    tone: "open" as const,
  }));
  return (
    <section aria-label="Playable fretboard" className="pb-4 pt-2">
      <div
        aria-live="polite"
        className={`mb-3 flex items-center gap-2.5 transition-opacity duration-500 ${hinted ? "pointer-events-none opacity-0" : "opacity-100"}`}
      >
        <span className="relative flex h-2.5 w-2.5" aria-hidden>
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brass-light opacity-70" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brass-light" />
        </span>
        <span className="text-sm font-medium text-ink-2">{hinted ? "" : "Pluck any string, or drag across them to strum"}</span>
      </div>
      <Fretboard dots={dots} frets={15} height={210} introStrum onFirstPluck={() => setHinted(true)} ariaLabel="Guitar neck: touch any string to hear it" />
      <div className="mt-2.5 flex flex-wrap justify-between gap-4 font-mono text-xs text-muted">
        <span>
          {tuning.name} tuning · {tuningLabel(tuning)} · Steel-string acoustic
        </span>
        <span>Touch any string · drag to strum</span>
      </div>
    </section>
  );
}
