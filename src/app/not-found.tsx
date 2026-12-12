import Link from "next/link";
import { Container, Eyebrow } from "@/components/ui";

export default function NotFound() {
  return (
    <main>
      <Container className="py-28">
        <Eyebrow className="mb-5">404</Eyebrow>
        <h1 className="font-display text-[clamp(48px,7vw,96px)] font-[350] leading-[0.95] tracking-[-0.04em]">That fret doesn’t exist.</h1>
        <p className="mt-5 max-w-md text-lg text-ink-2">The page you were after isn’t on this neck. Press ⌘K to search, or start somewhere familiar.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="metal rounded-full bg-accent px-5 py-3.5 text-sm font-medium text-accent-ink">Home</Link>
          <Link href="/chords" className="rounded-full border border-ink px-5 py-3.5 text-sm font-medium">Chords</Link>
        </div>
      </Container>
    </main>
  );
}
