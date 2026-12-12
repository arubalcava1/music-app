import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { Aside, ChipLink, Container, Eyebrow, PillLink, SectionHeading } from "@/components/ui";
import { ChordExplorer } from "@/components/chords/ChordExplorer";
import { QUALITIES, QUALITY_BY_SLUG, RELATED, allChordParams, canonicalRoot, getChord, inversions, rootsForQuality } from "@/lib/theory/chords";
import { scalesForChord } from "@/lib/theory/scales";
import { keysContaining } from "@/lib/theory/keys";
import { noteToSlug, pretty, resolveRoot } from "@/lib/theory/notes";

type Params = { root: string; quality: string };

export function generateStaticParams(): Params[] {
  return allChordParams().map(({ root, quality }) => ({ root: noteToSlug(root), quality: quality.slug }));
}

function resolve(p: Params) {
  const q = QUALITY_BY_SLUG[p.quality];
  const r = q && resolveRoot(p.root, rootsForQuality(q));
  if (!r || !q) notFound();
  if (!r.canonical) permanentRedirect(`/chords/${noteToSlug(r.note)}/${q.slug}`);
  return getChord(r.note, q);
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const p = await params;
  const q = QUALITY_BY_SLUG[p.quality];
  const r = q && resolveRoot(p.root, rootsForQuality(q));
  if (!r || !q) return {};
  const c = getChord(r.note, q);
  const notes = c.tones.map((t) => pretty(t.note)).join(", ");
  return {
    title: `${c.title} chord (${c.displaySymbol}) — guitar shapes & notes`,
    description: `How to play ${c.title} on guitar: ${notes}. Every voicing up the neck, finger positions, and the keys and scales it belongs to — with sound.`,
    alternates: { canonical: `/chords/${noteToSlug(r.note)}/${q.slug}` },
  };
}

const CHARACTER: Record<string, string> = {
  major: "That bright, settled sound is why it so often ends a song.",
  minor: "The flattened third turns the same shape darker and more inward.",
  diminished: "Two stacked minor thirds make it tense; it wants to move somewhere.",
  augmented: "Two major thirds leave it unresolved and slightly dreamlike.",
  power: "No third at all, so it is neither major nor minor. Built for distortion.",
  "dominant-7": "The flat seventh adds a restless pull back toward the chord a fifth below.",
  "major-7": "The major seventh softens it into something lush and unhurried.",
  "minor-7": "Mellow and open. The workhorse of soul, funk and jazz.",
  "half-diminished": "Uneasy but elegant; it usually sets up the V in a minor key.",
  "diminished-7": "Perfectly symmetrical, so it can slide in any direction.",
  sus2: "Swapping the third for a second leaves it open and unresolved.",
  sus4: "The fourth leans on the third it replaced, begging to resolve.",
  "7sus4": "A dominant chord that floats instead of pulling.",
  add9: "The ninth adds a shimmer on top without changing its mood.",
  "major-6": "Warm and a little vintage. A favourite ending in swing.",
  "minor-6": "Bittersweet, with a hint of mystery from the major sixth.",
  "dominant-9": "Rich and funky; the ninth fills out the restless seventh.",
  "major-9": "Airy and expansive, a lush colour for slow songs.",
  "minor-9": "Smoky and smooth. Neo-soul lives here.",
};

export default async function ChordPage({ params }: { params: Promise<Params> }) {
  const p = await params;
  const chord = resolve(p);
  const { root, quality, tones, rootChroma } = chord;
  const keys = keysContaining(rootChroma, quality.slug, chord.chromas);
  const scales = scalesForChord(root, chord.chromas);
  const related = (RELATED[quality.slug] ?? []).map((s) => QUALITY_BY_SLUG[s]);
  const inv = inversions(chord);

  const stack = tones.slice(1).map((t) => `${article(t.intervalName)} ${t.intervalName.toLowerCase()} (${t.semitones} ${t.semitones === 1 ? "fret" : "frets"} up)`);
  const linkFor = (q: (typeof QUALITIES)[number]) => `/chords/${noteToSlug(canonicalRoot(root, q))}/${q.slug}`;

  return (
    <main>
      <div className="border-b border-line">
        <Container className="flex flex-col gap-3 py-[18px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-[72px] text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Root</span>
            {rootsForQuality(quality).map((r) => (
              <PillLink key={r} href={`/chords/${noteToSlug(r)}/${quality.slug}`} active={r === root} className="font-display text-sm">
                {pretty(r)}
              </PillLink>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-[72px] text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Quality</span>
            {QUALITIES.map((q) => (
              <PillLink key={q.slug} href={linkFor(q)} active={q.slug === quality.slug}>
                {q.suffix ? q.suffix : "Major"}
              </PillLink>
            ))}
          </div>
        </Container>
      </div>

      <Container>
        <ChordExplorer
          title={chord.title}
          rootChroma={rootChroma}
          qualitySlug={quality.slug}
          tones={tones}
          heading={
            <>
              <Eyebrow className="mb-[18px]">
                Chord · {quality.group === "Triads" ? `${capitalise(quality.name)} triad` : quality.group === "Power chords" ? "Two-note power chord" : quality.group}
              </Eyebrow>
              <h1 className="font-display text-[clamp(60px,8vw,104px)] font-[350] leading-[0.9] tracking-[-0.04em]">{chord.title}</h1>
              <p className="mt-[18px] text-[15px] text-muted">
                Written <span className="font-mono text-ink">{chord.displaySymbol}</span>
                {quality.display.length > 0 && (
                  <>
                    {" "}or{" "}
                    <span className="font-mono text-ink">{quality.display.map((a) => pretty(root) + a).join(" · ")}</span>
                  </>
                )}
              </p>
            </>
          }
        />

        <section className="mt-14" aria-labelledby="where">
          <SectionHeading n="03" id="where">Where it lives</SectionHeading>
          <div className="flex flex-wrap gap-10">
            <LinkGroup title="In these keys" sub={keys.length ? "Tap one to see the whole family of chords." : "No single major or minor key holds all of its notes. It’s a chromatic colour."}>
              {keys.slice(0, 8).map((k) => (
                <ChipLink key={k.key.slug} href={`/keys/${k.key.slug}`} meta={k.numeral}>
                  {k.key.name}
                </ChipLink>
              ))}
            </LinkGroup>
            <LinkGroup title="Scales that fit" sub={`Every note of ${chord.title} is inside these.`}>
              {scales.slice(0, 6).map((s) => (
                <ChipLink key={s.type.slug} href={`/scales/${noteToSlug(s.root)}/${s.type.slug}`}>
                  {pretty(s.root)} {s.type.name}
                </ChipLink>
              ))}
            </LinkGroup>
            <LinkGroup title="Try instead" sub="Close cousins on the same root.">
              {related.map((q) => (
                <ChipLink key={q.slug} href={linkFor(q)} meta={q.suffix || "maj"}>
                  {pretty(canonicalRoot(root, q) + q.suffix)}
                </ChipLink>
              ))}
            </LinkGroup>
          </div>
        </section>

        <section className="mt-14 flex flex-wrap items-start gap-8">
          {inv.length > 0 && (
            <div className="min-w-0 flex-[1_1_560px]">
              <SectionHeading n="04">Inversions</SectionHeading>
              <div className="flex flex-wrap gap-3">
                {inv.map((i) => (
                  <div key={i.name} className="flex-[1_1_160px] rounded-[14px] border border-line-2 p-[18px]">
                    <div className="font-display text-[26px] leading-none">{i.name}</div>
                    <div className="mt-2 font-mono text-xs leading-relaxed text-muted">
                      {i.description} · {i.notes.join(" ")}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="flex-[1_1_320px]">
            <Aside>
              {chord.title} stacks {joinAnd(stack)} on {pretty(root)}. {CHARACTER[quality.slug]}
            </Aside>
          </div>
        </section>
      </Container>
    </main>
  );
}

function LinkGroup({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 flex-[1_1_280px]">
      <h3 className="mb-1.5 font-display text-[26px] leading-tight">{title}</h3>
      <p className="mb-4 text-sm text-muted">{sub}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function article(word: string) {
  return /^[aeiou]/i.test(word) ? "an" : "a";
}
function joinAnd(parts: string[]) {
  if (parts.length <= 1) return parts.join("");
  return parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1];
}
function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
