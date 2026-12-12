import type { Metadata } from "next";
import Link from "next/link";
import { Container, Eyebrow } from "@/components/ui";
import { PROGRESSIONS, encodeDegrees } from "@/lib/theory/progressions";
import { chordLabel, getKey, numeralFor } from "@/lib/theory/keys";

export const metadata: Metadata = {
  title: "Chord progressions for guitar",
  description: "Famous chord progressions in Roman numerals, playable in any key: the four-chord song, ii–V–I, twelve-bar blues, Andalusian and more.",
};

export default function ProgressionsPage() {
  const C = getKey("C", "major");
  const A = getKey("A", "minor");
  return (
    <main>
      <Container>
        <section className="pb-10 pt-16">
          <Eyebrow className="mb-5">Progressions</Eyebrow>
          <h1 className="max-w-3xl font-display text-[clamp(48px,6vw,80px)] font-[350] leading-[0.95] tracking-[-0.035em]">Chord progressions worth borrowing.</h1>
          <p className="mt-5 max-w-xl text-lg text-ink-2">Written in Roman numerals so they work in any key. Open one, change key on the circle, and it moves with you.</p>
        </section>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-3">
          {PROGRESSIONS.map((p) => {
            const k = p.mode === "major" ? C : A;
            return (
              <Link
                key={p.id}
                href={`/keys/${k.slug}?p=${encodeDegrees(p.degrees)}${p.dominant ? "&chords=dom" : ""}`}
                className="glass group flex flex-col gap-3 rounded-[18px] border border-line-2 bg-paper-3 p-6 text-ink transition-colors hover:border-ink"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-brass-ink">{p.mood}</span>
                  <span className="font-mono text-xs text-muted">{p.mode}</span>
                </div>
                <span className="font-display text-[26px] leading-tight">{p.degrees.map((d) => numeralFor(k.chords[d], p.dominant ? "dom" : "triad")).join(" – ")}</span>
                <span className="font-mono text-sm text-ink-2">
                  In {k.name}: {p.degrees.map((d) => chordLabel(k.chords[d], p.dominant ? "dom" : "triad")).join(" ")}
                </span>
                <span className="text-sm leading-relaxed text-muted">
                  <strong className="font-semibold text-ink">{p.name}.</strong> {p.note}
                </span>
                <span className="mt-auto pt-2 text-sm font-medium transition-transform group-hover:translate-x-1">Open in the builder →</span>
              </Link>
            );
          })}
        </div>
      </Container>
    </main>
  );
}
