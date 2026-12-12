import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TrainSession } from "@/features/train/TrainSession";
import { MODE_LIST, MODE_META, type ModeId } from "@/features/train/meta";

type Params = { mode: string };

export function generateStaticParams(): Params[] {
  return MODE_LIST.map((mode) => ({ mode }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { mode } = await params;
  const m = MODE_META[mode as ModeId];
  if (!m) return {};
  return { title: `${m.h1.replace(/\.$/, "")} — ear training`, description: m.blurb };
}

export default async function TrainModePage({ params }: { params: Promise<Params> }) {
  const { mode } = await params;
  if (!(MODE_LIST as string[]).includes(mode)) notFound();
  return <TrainSession modeId={mode as ModeId} />;
}
