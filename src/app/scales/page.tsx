import type { Metadata } from "next";
import Link from "next/link";
import { Container, Eyebrow } from "@/components/ui";
import { SCALES, getScale, rootsFor, type ScaleGroup } from "@/lib/theory/scales";
import { noteToSlug, pretty } from "@/lib/theory/notes";
import { TONE_COLORS } from "@/lib/ui/tones";

export const metadata: Metadata = {
  title: "Guitar scales — pentatonics, modes and minors",
  description: "Major, minor, pentatonic, blues and every mode on guitar: full-neck maps, positions and playback.",
};

const GROUPS: ScaleGroup[] = ["Essentials", "Modes", "Minor family"];

export default function ScalesIndex() {
  return (
    <main>
      <Container>
        <section className="pb-10 pt-16">
          <Eyebrow className="mb-5">Scales</Eyebrow>
          <h1 className="max-w-3xl font-display text-[clamp(48px,6vw,80px)] font-[350] leading-[0.95] tracking-[-0.035em]">Maps for the whole neck.</h1>
          <p className="mt-5 max-w-xl text-lg text-ink-2">Start with the essentials. Every scale shows its notes in colour, the positions to learn, and the chords that fit.</p>
        </section>
        {GROUPS.map((g) => (
          <section key={g} className="mt-10">
            <h2 className="border-t border-ink pb-5 pt-3.5 text-xs font-semibold uppercase tracking-[0.16em]">{g}</h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3">
              {SCALES.filter((s) => s.group === g).map((s) => {
                const root = s.flavour === "minor" ? "A" : "G";
                const info = getScale(root, s);
                return (
                  <div key={s.slug} className="glass flex flex-col gap-4 rounded-[18px] border border-line-2 bg-paper-3 p-6">
                    <Link href={`/scales/${noteToSlug(root)}/${s.slug}`} className="font-display text-[30px] capitalize leading-none text-ink hover:text-brass-ink">
                      {s.name}
                    </Link>
                    <p className="text-sm leading-relaxed text-ink-2">{s.blurb}</p>
                    <div className="flex flex-wrap gap-1" aria-label="Formula">
                      {info.tones.map((t) => (
                        <span key={t.degree} className="rounded-full px-2 py-1 font-mono text-xs font-semibold" style={{ background: TONE_COLORS[t.role].bg, color: TONE_COLORS[t.role].fg }}>
                          {t.degree}
                        </span>
                      ))}
                    </div>
                    <div className="mt-auto flex flex-wrap gap-1 border-t border-line-2 pt-4">
                      {rootsFor(s).map((r) => (
                        <Link key={r} href={`/scales/${noteToSlug(r)}/${s.slug}`} className="flex h-8 min-w-8 items-center justify-center rounded-md px-1 font-display text-sm text-ink-2 hover:bg-accent hover:text-accent-ink">
                          {pretty(r)}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </Container>
    </main>
  );
}
