import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Aside, Container, Eyebrow, PillLink, SectionHeading } from "@/components/ui";
import { ScaleExplorer } from "@/components/scales/ScaleExplorer";
import { SCALES, SCALE_BY_SLUG, allScaleParams, chordsThatFit, getScale, relatedScales, rootsFor, type ScaleGroup } from "@/lib/theory/scales";
import { noteToSlug, pretty, resolveRoot } from "@/lib/theory/notes";

type Params = { root: string; scale: string };

export function generateStaticParams(): Params[] {
  return allScaleParams().map(({ root, type }) => ({ root: noteToSlug(root), scale: type.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const p = await params;
  const type = SCALE_BY_SLUG[p.scale];
  const r = type && resolveRoot(p.root, rootsFor(type));
  if (!type || !r) return {};
  const s = getScale(r.note, type);
  return {
    title: `${s.title} scale on guitar — positions & notes`,
    description: `${s.title}: ${s.tones.map((t) => pretty(t.note)).join(" ")}. Every position on the neck, played back note by note, plus the chords that fit.`,
    alternates: { canonical: `/scales/${noteToSlug(r.note)}/${type.slug}` },
  };
}

const GROUPS: ScaleGroup[] = ["Essentials", "Modes", "Minor family"];

export default async function ScalePage({ params }: { params: Promise<Params> }) {
  const p = await params;
  const type = SCALE_BY_SLUG[p.scale];
  if (!type) notFound();
  const r = resolveRoot(p.root, rootsFor(type));
  if (!r) notFound();
  if (!r.canonical) permanentRedirect(`/scales/${noteToSlug(r.note)}/${type.slug}`);
  const info = getScale(r.note, type);
  const fits = chordsThatFit(info);
  const related = relatedScales(info);
  const roots = rootsFor(type);

  return (
    <main>
      <div className="border-b border-line">
        <Container className="flex flex-col gap-3 py-[18px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-[72px] text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Root</span>
            {roots.map((x) => (
              <PillLink key={x} href={`/scales/${noteToSlug(x)}/${type.slug}`} active={x === info.root} className="font-display text-sm">
                {pretty(x)}
              </PillLink>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {GROUPS.map((g) => (
              <div key={g} className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{g}</span>
                {SCALES.filter((s) => s.group === g).map((s) => {
                  const rr = rootsFor(s).find((x) => resolveRoot(noteToSlug(info.root), [x])) ?? info.root;
                  return (
                    <PillLink key={s.slug} href={`/scales/${noteToSlug(rr)}/${s.slug}`} active={s.slug === type.slug} className="capitalize">
                      {s.name}
                    </PillLink>
                  );
                })}
              </div>
            ))}
          </div>
        </Container>
      </div>

      <Container>
        <ScaleExplorer
          title={info.title}
          rootChroma={info.rootChroma}
          tones={info.tones}
          heading={
            <>
              <Eyebrow className="mb-[18px]">
                Scale · {info.tones.length} notes · Root {pretty(info.root)}
              </Eyebrow>
              <h1 className="font-display text-[clamp(52px,7.4vw,96px)] font-[350] leading-[0.92] tracking-[-0.04em]">{info.title}</h1>
              <p className="mt-[18px] max-w-md text-[15px] text-ink-2">{type.blurb}</p>
            </>
          }
        />

        <section className="mt-14 flex flex-wrap gap-10">
          <div className="min-w-0 flex-[1_1_520px]">
            <SectionHeading n="02">Chords that fit</SectionHeading>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2.5">
              {fits.map((c) => (
                <Link
                  key={c.root + c.quality.slug}
                  href={`/chords/${noteToSlug(c.root)}/${c.quality.slug}`}
                  className="rounded-[14px] border border-line-2 p-[18px] text-ink transition-colors hover:border-ink"
                >
                  <div className="font-display text-[28px] leading-none">{pretty(c.root + c.quality.suffix)}</div>
                  <div className="mt-2 font-mono text-xs text-muted">on {c.degree}</div>
                </Link>
              ))}
            </div>
          </div>
          <div className="min-w-0 flex-[1_1_420px]">
            <SectionHeading n="03">Relatives</SectionHeading>
            {related.map((x) => (
              <Link
                key={x.root + x.type.slug}
                href={`/scales/${noteToSlug(x.root)}/${x.type.slug}`}
                className="flex items-baseline justify-between gap-4 border-b border-line-2 py-4 text-ink transition-colors hover:text-brass-ink"
              >
                <span className="font-display text-[21px] leading-tight">
                  {pretty(x.root)} {x.type.name}
                </span>
                <span className="text-right text-[13px] text-muted">{x.note}</span>
              </Link>
            ))}
          </div>
        </section>

        <div className="mt-12 max-w-[820px]">
          <Aside>
            Practice tip: switch the drone on and play position 1 slowly. Listen to how each note sits against {pretty(info.root)}. Lean on the{" "}
            {type.colour} ({pretty(info.tones.find((t) => t.degree === type.colour)?.note ?? "")}): it’s the note that gives {type.name} its sound.
          </Aside>
        </div>
      </Container>
    </main>
  );
}
