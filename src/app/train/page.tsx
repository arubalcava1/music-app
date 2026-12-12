import type { Metadata } from "next";
import { Container, Eyebrow } from "@/components/ui";
import { TrainHub } from "@/features/train/TrainHub";

export const metadata: Metadata = {
  title: "Guitar ear training",
  description: "Train your ear on guitar: name open strings, find notes on the neck, hear intervals and chord qualities. Adaptive, short sessions.",
};

export default function TrainPage() {
  return (
    <main>
      <Container>
        <section className="pb-10 pt-16">
          <Eyebrow className="mb-5">Ear training</Eyebrow>
          <h1 className="max-w-3xl font-display text-[clamp(48px,6vw,80px)] font-[350] leading-[0.95] tracking-[-0.035em]">Three minutes a day.</h1>
          <p className="mt-5 max-w-xl text-lg text-ink-2">Ten rounds, instant feedback, and the notes you miss come back more often until they don’t.</p>
        </section>
        <TrainHub />
      </Container>
    </main>
  );
}
