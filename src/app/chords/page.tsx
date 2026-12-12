import type { Metadata } from "next";
import Link from "next/link";
import { Container, Eyebrow } from "@/components/ui";
import { QUALITIES, rootsForQuality, type ChordGroup } from "@/lib/theory/chords";
import { CHORD_ROOTS, noteToSlug, pretty } from "@/lib/theory/notes";

export const metadata: Metadata = {
  title: "Guitar chords — every root and quality",
  description: "Every guitar chord from C to B: major, minor, sevenths, sus, add9 and more, with shapes up the neck and sound.",
};

const GROUPS: ChordGroup[] = ["Triads", "Power chords", "Sevenths", "Suspended & added", "Extended"];

export default function ChordsIndex() {
  return (
    <main>
      <Container>
        <section className="pb-10 pt-16">
          <Eyebrow className="mb-5">Chords</Eyebrow>
          <h1 className="max-w-3xl font-display text-[clamp(48px,6vw,80px)] font-[350] leading-[0.95] tracking-[-0.035em]">Every chord, every shape.</h1>
          <p className="mt-5 max-w-xl text-lg text-ink-2">Pick a root and a quality. Each page shows the notes, every playable voicing up the neck, and the keys it lives in.</p>
        </section>

        {GROUPS.map((g) => {
          const qs = QUALITIES.filter((q) => q.group === g);
          return (
            <section key={g} className="mt-10" aria-labelledby={`g-${g}`}>
              <h2 id={`g-${g}`} className="border-t border-ink pb-4 pt-3.5 text-xs font-semibold uppercase tracking-[0.16em]">
                {g}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse">
                  <thead className="sr-only">
                    <tr>
                      <th>Quality</th>
                      {CHORD_ROOTS.map((r) => (
                        <th key={r}>{r}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {qs.map((q) => (
                      <tr key={q.slug} className="border-b border-line-2">
                        <th scope="row" className="w-44 py-2 pr-4 text-left align-middle">
                          <span className="font-display text-lg font-normal capitalize">{q.name}</span>
                        </th>
                        {rootsForQuality(q).map((r) => (
                          <td key={r} className="p-1">
                            <Link
                              href={`/chords/${noteToSlug(r)}/${q.slug}`}
                              className="flex h-11 items-center justify-center rounded-lg font-mono text-[13px] text-ink transition-colors hover:bg-accent hover:text-accent-ink"
                            >
                              {pretty(r + q.suffix)}
                            </Link>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </Container>
    </main>
  );
}
