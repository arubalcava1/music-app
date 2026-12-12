import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Container, Eyebrow } from "@/components/ui";
import { CircleOfFifths } from "@/components/keys/CircleOfFifths";
import { KeyStudio } from "@/components/keys/KeyStudio";
import { allKeys, capoSuggestion, chordName, getKey, keySlug, neighbours, parseKeySlug } from "@/lib/theory/keys";
import { pretty } from "@/lib/theory/notes";

type Params = { key: string };

export function generateStaticParams(): Params[] {
  return allKeys().map(({ tonic, mode }) => ({ key: keySlug(tonic, mode) }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { key } = await params;
  const parsed = parseKeySlug(key);
  if (!parsed) return {};
  const k = getKey(parsed.tonic, parsed.mode);
  return {
    title: `Key of ${k.name} — chords & progressions for guitar`,
    description: `The chords in ${k.name}: ${k.chords.map((c) => chordName(c, false)).join(", ")}. Hear them, build a progression and loop it.`,
    alternates: { canonical: `/keys/${k.slug}` },
  };
}

export default async function KeyPage({ params }: { params: Promise<Params> }) {
  const { key } = await params;
  const parsed = parseKeySlug(key);
  if (!parsed) notFound();
  if (!parsed.canonical) permanentRedirect(`/keys/${keySlug(parsed.tonic, parsed.mode)}`);
  const k = getKey(parsed.tonic, parsed.mode);
  const [left, right] = neighbours(k.tonic, k.mode);

  return (
    <main>
      <Container>
        <KeyStudio
          keyInfo={k}
          capoTip={capoSuggestion(k.tonic, k.mode)}
          circle={
            <>
              <div className="hidden sm:block">
                <CircleOfFifths active={{ tonic: k.tonic, mode: k.mode }} />
              </div>
              <div className="mx-auto sm:hidden">
                <CircleOfFifths active={{ tonic: k.tonic, mode: k.mode }} size={320} />
              </div>
            </>
          }
          heading={
            <>
              <Eyebrow className="mb-4">Key · {k.signature}</Eyebrow>
              <h1 className="font-display text-[clamp(52px,7vw,92px)] font-[350] leading-[0.92] tracking-[-0.04em]">{k.name}</h1>
              <p className="mb-8 mt-4 text-base text-ink-2">
                Relative {k.relative.mode}{" "}
                <Link href={`/keys/${k.relative.slug}`} className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
                  {k.relative.name}
                </Link>{" "}
                · Next door:{" "}
                <Link href={`/keys/${left.slug}`} className="underline decoration-line underline-offset-4 hover:decoration-ink">
                  {left.name}
                </Link>{" "}
                and{" "}
                <Link href={`/keys/${right.slug}`} className="underline decoration-line underline-offset-4 hover:decoration-ink">
                  {right.name}
                </Link>
                <span className="block pt-1 font-mono text-xs text-muted">{k.scale.map(pretty).join(" · ")}</span>
              </p>
            </>
          }
        />
      </Container>
    </main>
  );
}
