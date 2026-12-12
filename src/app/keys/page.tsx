import type { Metadata } from "next";
import Link from "next/link";
import { Container, Eyebrow } from "@/components/ui";
import { CircleOfFifths } from "@/components/keys/CircleOfFifths";
import { CIRCLE_MAJOR, CIRCLE_MINOR, getKey } from "@/lib/theory/keys";

export const metadata: Metadata = {
  title: "Keys & the circle of fifths",
  description: "Pick a key on the circle of fifths to hear its chords and build a progression on guitar.",
};

export default function KeysIndex() {
  return (
    <main>
      <Container>
        <section className="flex flex-wrap items-center gap-14 pb-12 pt-16">
          <div className="hidden sm:block">
            <CircleOfFifths />
          </div>
          <div className="mx-auto sm:hidden">
            <CircleOfFifths size={320} />
          </div>
          <div className="min-w-0 flex-[1_1_420px]">
            <Eyebrow className="mb-5">Keys</Eyebrow>
            <h1 className="font-display text-[clamp(48px,6vw,80px)] font-[350] leading-[0.95] tracking-[-0.035em]">Pick a key. Write something.</h1>
            <p className="mt-5 max-w-lg text-lg text-ink-2">
              Each key is a family of seven chords that belong together. Neighbours on the circle share all but one note, which is why moving between them sounds so natural.
            </p>
            <Link href="/progressions" className="mt-7 inline-block rounded-full border border-ink px-5 py-3 text-sm font-medium hover:bg-paper-2">
              Browse famous progressions →
            </Link>
          </div>
        </section>
        {(["major", "minor"] as const).map((mode) => (
          <section key={mode} className="mt-6">
            <h2 className="border-t border-ink pb-5 pt-3.5 text-xs font-semibold uppercase tracking-[0.16em]">{mode} keys</h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-2">
              {(mode === "major" ? CIRCLE_MAJOR : CIRCLE_MINOR).map((t) => {
                const k = getKey(t, mode);
                return (
                  <Link key={k.slug} href={`/keys/${k.slug}`} className="rounded-[14px] border border-line-2 p-4 text-ink transition-colors hover:border-ink">
                    <div className="font-display text-2xl leading-none">{k.name}</div>
                    <div className="mt-2 font-mono text-xs text-muted">{k.signature}</div>
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </Container>
    </main>
  );
}
