import type { MetadataRoute } from "next";
import { allChordParams } from "@/lib/theory/chords";
import { allScaleParams } from "@/lib/theory/scales";
import { allKeys, keySlug } from "@/lib/theory/keys";
import { noteToSlug } from "@/lib/theory/notes";
import { MODE_LIST } from "@/features/train/meta";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const paths = [
    "/",
    "/chords",
    "/scales",
    "/keys",
    "/progressions",
    "/train",
    ...MODE_LIST.map((m) => `/train/${m}`),
    ...allChordParams().map(({ root, quality }) => `/chords/${noteToSlug(root)}/${quality.slug}`),
    ...allScaleParams().map(({ root, type }) => `/scales/${noteToSlug(root)}/${type.slug}`),
    ...allKeys().map(({ tonic, mode }) => `/keys/${keySlug(tonic, mode)}`),
  ];
  return paths.map((p) => ({ url: base + p }));
}
