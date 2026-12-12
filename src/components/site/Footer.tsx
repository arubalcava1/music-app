import Link from "next/link";
import { LogoMark } from "./Logo";

export function Footer() {
  return (
    <footer className="relative z-[1] mt-24 border-t border-line pb-24 md:pb-0">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-start justify-between gap-8 px-5 py-10 md:px-8">
        <div className="max-w-sm">
          <div className="flex items-center gap-2.5">
            <LogoMark size={24} />
            <span className="font-display text-lg font-medium">Fretwork</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted">A guitar companion. Chords, scales, keys and ear training on one neck you can hear.</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-12 gap-y-2.5 text-sm">
          <Link href="/chords" className="text-ink-2 hover:text-brass-ink">Chords</Link>
          <Link href="/keys" className="text-ink-2 hover:text-brass-ink">Keys</Link>
          <Link href="/scales" className="text-ink-2 hover:text-brass-ink">Scales</Link>
          <Link href="/progressions" className="text-ink-2 hover:text-brass-ink">Progressions</Link>
          <Link href="/train" className="text-ink-2 hover:text-brass-ink">Ear training</Link>
        </nav>
        <p className="w-full text-xs leading-relaxed text-muted">
          Acoustic guitar samples recorded by the University of Iowa Electronic Music Studios, via tonejs-instruments (CC BY 3.0).
        </p>
      </div>
    </footer>
  );
}
