// Downloads the acoustic guitar multi-samples used by the audio engine.
// Source: nbrosowsky/tonejs-instruments (samples CC-BY 3.0; acoustic guitar
// recorded by the University of Iowa Electronic Music Studios).
// Writes public/samples/guitar-acoustic/*.mp3 and a manifest.json listing what exists.
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const BASE = "https://raw.githubusercontent.com/nbrosowsky/tonejs-instruments/master/samples/guitar-acoustic/";
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "samples", "guitar-acoustic");
const NAMES = ["C", "Cs", "D", "Ds", "E", "F", "Fs", "G", "Gs", "A", "As", "B"];

// E2 (midi 40) up to E5 (midi 76) covers 22 frets on every string in standard tuning.
const notes = [];
for (let midi = 40; midi <= 76; midi++) notes.push(NAMES[midi % 12] + (Math.floor(midi / 12) - 1));

await mkdir(OUT, { recursive: true });
const found = [];
for (const n of notes) {
  const res = await fetch(BASE + n + ".mp3");
  if (!res.ok) continue;
  await writeFile(path.join(OUT, n + ".mp3"), Buffer.from(await res.arrayBuffer()));
  found.push(n);
}
await writeFile(path.join(OUT, "manifest.json"), JSON.stringify({ source: "tonejs-instruments (CC-BY 3.0) · University of Iowa EMS", notes: found }, null, 2));
console.log(`Saved ${found.length} samples: ${found.join(" ")}`);
