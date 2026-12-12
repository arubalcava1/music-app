import Link from "next/link";
import { Container, Eyebrow } from "@/components/ui";
import { HomeNeck } from "@/components/home/HomeNeck";
import { TodayCard } from "@/components/home/TodayCard";
import { PROGRESSIONS, encodeDegrees } from "@/lib/theory/progressions";
import { getKey, numeralFor } from "@/lib/theory/keys";
import { TONE_COLORS } from "@/lib/ui/tones";

const chip = (t: string, tone: keyof typeof TONE_COLORS) => ({ t, ...TONE_COLORS[tone] });

const DOORS = [
  { n: "01", title: "Chords", href: "/chords/a/major", desc: "Every shape up the neck, the notes inside it, and the keys it lives in.", chips: [chip("A", "root"), chip("C♯", "third"), chip("E", "fifth")] },
  { n: "02", title: "Scales", href: "/scales/a/minor-pentatonic", desc: "Full-neck maps and every position, played back note by note.", chips: [chip("1", "root"), chip("♭3", "third"), chip("4", "other"), chip("5", "fifth"), chip("♭7", "seventh")] },
  { n: "03", title: "Keys", href: "/keys/g-major", desc: "Pick a key, hear its chords, and build progressions you can loop.", chips: [chip("I", "root"), chip("IV", "other"), chip("V", "other"), chip("vi", "other")] },
  { n: "04", title: "Train", href: "/train", desc: "Short ear-training sessions that learn which notes you miss.", chips: [chip("E", "other"), chip("A", "other"), chip("D", "other"), chip("G", "other")] },
];

export default function Home() {
  const c = getKey("C", "major");
  const borrow = PROGRESSIONS.filter((p) => ["axis", "sensitive", "ii-v-i", "blues"].includes(p.id));
  return (
    <main>
      <Container>
        <section className="flex flex-wrap items-end justify-between gap-12 pb-12 pt-16 md:pt-24">
          <div className="rise min-w-0 flex-[1_1_620px]">
            <Eyebrow className="mb-6">A guitar companion</Eyebrow>
            <h1 className="font-display text-[clamp(60px,9vw,116px)] font-[350] leading-[0.92] tracking-[-0.04em]">
              Pluck a <span className="text-root dark:text-role-root">string.</span>
            </h1>
          </div>
          <div className="rise flex flex-[0_1_400px] flex-col gap-6 [animation-delay:120ms]">
            <p className="text-[19px] leading-relaxed text-ink-2">
              Chords, scales, keys and ear training on one neck you can hear. Pick a lens, and every note answers back.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/train/strings" className="metal rounded-full bg-accent px-[22px] py-[15px] text-[15px] font-medium leading-none text-accent-ink transition-transform hover:-translate-y-0.5">
                Start ear training
              </Link>
              <Link href="/chords" className="glass rounded-full border border-ink px-[22px] py-[14px] text-[15px] font-medium leading-none text-ink transition-colors hover:bg-paper-2">
                Explore chords
              </Link>
            </div>
          </div>
        </section>

        <HomeNeck />

        <section className="pt-[72px]" aria-labelledby="doors">
          <div className="flex items-baseline justify-between gap-4 border-b border-ink pb-3.5">
            <h2 id="doors" className="text-xs font-semibold uppercase leading-none tracking-[0.16em]">Four ways in</h2>
            <span className="font-mono text-xs text-muted">⌘K jumps anywhere</span>
          </div>
          <div className="flex flex-wrap">
            {DOORS.map((d) => (
              <Link
                key={d.n}
                href={d.href}
                className="group flex min-w-0 flex-[1_1_260px] flex-col gap-3.5 border-b border-r border-line px-6 pb-8 pt-7 text-ink transition-colors hover:bg-paper-2"
              >
                <span className="font-mono text-xs text-brass-ink">{d.n}</span>
                <span className="font-display text-[42px] leading-none tracking-[-0.02em]">{d.title}</span>
                <span className="text-[15px] leading-normal text-ink-2">{d.desc}</span>
                <span className="mt-1 flex flex-wrap gap-1.5" aria-hidden>
                  {d.chips.map((c, i) => (
                    <span key={i} className="rounded-full px-2.5 py-1.5 font-mono text-xs font-semibold leading-none" style={{ background: c.bg, color: c.fg }}>
                      {c.t}
                    </span>
                  ))}
                </span>
                <span className="mt-2 text-sm font-medium transition-transform group-hover:translate-x-1">Open →</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-[72px] flex flex-wrap gap-6">
          <TodayCard />
          <div className="flex flex-[1_1_360px] flex-col gap-0.5 rounded-[20px] border border-line px-6 py-8">
            <Eyebrow className="mx-2 mb-3.5">Progressions to borrow</Eyebrow>
            {borrow.map((p) => (
              <Link
                key={p.id}
                href={`/keys/c-major?p=${encodeDegrees(p.degrees)}${p.dominant ? "&chords=dom" : ""}`}
                className="flex items-center justify-between gap-3 rounded-[10px] border-b border-line-2 px-2 py-3.5 text-ink transition-colors hover:bg-paper-2"
              >
                <span className="font-display text-[17px] leading-none">{p.degrees.slice(0, 4).map((d) => numeralFor(c.chords[d], p.dominant ? "dom" : "triad")).join(" – ")}{p.degrees.length > 4 ? " …" : ""}</span>
                <span className="text-[13px] text-muted">{p.mood}</span>
              </Link>
            ))}
            <Link href="/progressions" className="mx-2 mt-4 text-sm font-medium text-ink hover:text-brass-ink">
              All progressions →
            </Link>
          </div>
        </section>
      </Container>
    </main>
  );
}
