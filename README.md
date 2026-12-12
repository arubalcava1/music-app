# Fretwork

A guitar companion: chords, scales, keys and ear training on one fretboard you can hear.

## Features

- **Chords**: every root and quality, with playable voicings up the neck, finger diagrams, notes and intervals, and the keys and scales each chord belongs to.
- **Scales**: full-neck maps, the positions guitarists learn, playback with a moving highlight, and a drone to practise against.
- **Keys & progressions**: an interactive circle of fifths, the chords of every key, and a progression builder that loops with real strums. Progressions are shareable by link.
- **Ear training**: name the open string, find notes on the neck, hear intervals and chord qualities. Sessions adapt to what you miss.
- Instrument settings (six tunings, capo, left-handed neck, note labels), light and dark themes, and ⌘K search.

## Stack

Next.js 16 (App Router, static generation) · TypeScript · Tailwind CSS 4 · Tone.js · tonal · Zustand

## Getting started

```bash
npm install
npm run dev          # http://localhost:3000
```

Other scripts:

```bash
npm run build && npm start   # production build
npm test                     # unit tests (theory, voicings, positions)
npm run fetch-samples        # re-download the guitar samples into public/samples
```

Optional: copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SITE_URL` to your domain (used for the sitemap and link previews).

## Deploying (Cloudflare Workers)

The app runs on Cloudflare Workers via [OpenNext](https://opennext.js.org/cloudflare). Config lives in `wrangler.jsonc` and `open-next.config.ts`.

- **Git-connected builds** (Workers → Settings → Build):
  - Build command: `npx opennextjs-cloudflare build`
  - Deploy command: `npx opennextjs-cloudflare deploy`
  - Optional variable: `NEXT_PUBLIC_SITE_URL`
- **From your machine:** `npm run deploy`. Test the Worker locally first with `npm run preview`.

The Worker name in `wrangler.jsonc` (`music-app`) must match the name in the Cloudflare dashboard.

## Project structure

```
src/app/              routes: /chords, /scales, /keys, /progressions, /train
src/components/       fretboard, chord diagram, site chrome, page explorers
src/features/train/   ear-training modes and session
src/lib/theory/       notes, chords, scales, keys, progressions
src/lib/guitar/       tunings, voicing generator, scale positions
src/lib/audio/        audio engine (Tone.js sampler)
```

## Credits

Acoustic guitar samples were recorded by the University of Iowa Electronic Music Studios and are distributed via [nbrosowsky/tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

## License

No license has been chosen yet. Until one is added, all rights are reserved.
