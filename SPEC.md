# Guitar Knowledge Site — Product & Design Spec (v1)

## Context
chord.rocks has useful content but feels dated. It mixes 19 instruments, ~50 ungrouped tunings (including joke presets), three redundant nav systems, and a flat wall of controls. Its chords, scales and keys are islands that don't link to each other, and it has no ear training.

We're building a **guitar-only**, modern, premium reference + practice tool. Decisions made so far:
- **Aesthetic:** Warm luthier (cream/charcoal, rosewood, serif display)
- **Audio:** Real multi-sampled guitar
- **Business:** Free, no login, SEO-first (progress stored locally; accounts later)
- **MVP:** Ear training · Chords + Scales · Keys & Progressions. Mic tuner + full tunings library are Phase 2 (MVP ships a curated tuning switcher).

Working folder `C:\Users\andr3\Desktop\music-app` is empty, so this is a greenfield build.

---

## 1. Product concept: "One neck, many lenses"
The core idea that sets this apart: **a single, beautiful, playable fretboard sits at the heart of every page.** Chords, scales, keys and ear training are *lenses* laid over the same neck, so users build one mental map instead of jumping between unrelated tools.

- Every page answers one question ("What is A major?", "What chords are in G?") and **links to the next natural question** with inline chips: *In these keys → G, D, E*; *Scales that fit → A Mixolydian*.
- Every view is a **shareable URL**: `/chords/a/major?tuning=drop-d&capo=2`.
- Sound is everywhere. Anything you can see, you can hear with one tap.

**Name: Fretwork** (chosen 2026-12-06). The logo mark is a rosewood tile with two frets and a brass note dot. Domain and trademark still need checking.

---

## 2. What makes a site look and feel like $20k+
These are the quality signals we design to. Each one is a requirement, not a nice-to-have.

| Signal | What it means here |
|---|---|
| **Restraint** | One accent color, a strict 4/8pt spacing grid, generous whitespace, no visual noise. Every element earns its place. |
| **Typography as identity** | A characterful serif display face, a refined UI sans and a mono for fret numbers. Tight tracking on headlines, tabular numerals, small-caps labels. |
| **A signature component** | The fretboard is bespoke SVG artwork (rosewood grain, nickel frets, bone inlays, strings drawn at their real gauges, wound strings textured), not a grid of divs. Plucked strings *visibly vibrate* and decay. |
| **Sound design** | Real recorded guitar, humanized strums and natural ring-out. Optional tactile UI ticks. Audio is the clearest "expensive" tell on a music site. |
| **Motion with physics** | Spring-based transitions, shared-element morphs (chord card → chord page), staggered reveals. Always 60fps, always meaningful, with `prefers-reduced-motion` respected. |
| **Speed is luxury** | Pages are static and prefetched; navigation is instant. LCP < 1.2s, INP < 100ms, zero layout shift. |
| **Modern navigation** | ⌘K command palette with natural queries ("am7", "dorian in d", "key of e"), full keyboard shortcuts, and a mobile bottom tab bar. |
| **Finished edges** | Designed empty, loading and error states, a custom 404 ("That fret doesn't exist"), custom focus rings, and branded OG images generated for every chord and scale page. |
| **Coherent system** | Design tokens drive everything; color *means* something (the interval color system, §4) and is identical on every page. |
| **Accessibility** | WCAG AA contrast, screen-reader text for diagrams ("A major, open position: x-0-2-2-2-0"), and everything usable from the keyboard. |
| **Craft copy** | A short, confident, slightly warm voice. Theory is explained in one sentence, with "go deeper" text available. No walls of text. |

---

## 3. Information architecture
**Primary nav (4 items + search):** `Chords · Scales · Keys · Train` · ⌘K · ⚙ Instrument
On mobile these become a bottom tab bar, and the Instrument settings open as a bottom sheet.

```
/                         Home: playable hero neck + 4 doors + daily training card
/chords                   Root × quality matrix, filterable
/chords/[root]/[quality]  e.g. /chords/a/major
/scales                   Grouped: Essentials · Modes · Minor family
/scales/[root]/[scale]    e.g. /scales/a/minor-pentatonic
/keys                     Interactive circle of fifths
/keys/[key]               e.g. /keys/g-major
/progressions             Library of famous progressions (mood-tagged)
/write                    Progression builder (state lives in the URL)
/train                    Ear training hub + stats
/train/[mode]             strings · notes · intervals · chords
```
There are no breadcrumbs. Page headers plus cross-link chips provide context.

**Global "Instrument" settings** (persisted, written to the URL when not the default):
- Tuning (curated MVP list): Standard, Half-step down, Drop D, DADGAD, Open G, Open D
- Capo (0–12), handedness, note labels (names / intervals / degrees / off), sound (acoustic / clean electric), volume
- Sharps/flats are chosen automatically from the key context and can be overridden

---

## 4. Visual design system: "Warm luthier"
**Mood:** a high-end guitar workshop crossed with a beautifully printed theory book. Editorial layouts with numbered sections, hairline rules, small-caps labels and footnote-style asides.

**Color (light / "Day"):**
- Paper `#F4EFE6` · Paper-2 `#EBE3D4` · Ink `#1C1A17` · Ink-muted `#6B6358`
- Rosewood `#3B2418` (fretboard) · Bone `#EDE3CF` (nut, inlays) · Nickel (frets, as a gradient)
- Accent: Brass `#B8862F`

**Dark / "Evening" mode:** an ebony `#15120F` base, warm off-white text, the same accents.

**Interval color system** (the signature, used everywhere):
- Root = Vermilion lacquer `#B4412C`
- 3rd = Brass `#C8952C`
- 5th = Sage `#4F6B52`
- 7th = Slate `#3E5C7A`
- Other tones = Bone outline

All combinations need contrast-checked label text.

**Type (free only):** Fraunces for display, Geist for UI, Geist Mono for frets and tab. Headlines are set upright, with no italic words.

**Texture:** a 2–3% paper-grain noise overlay, and an SVG grain on the rosewood. Use photographic imagery sparingly or not at all; the illustrated neck is the hero.

**Components:** Fretboard (horizontal on desktop, vertical on mobile), Chord diagram card, Voicing carousel, Interval chip, Roman-numeral chord tile, Circle-of-fifths dial, Progression timeline, Train answer pad, Stat ring, Command palette, Instrument sheet.

---

## 5. Feature spec (MVP)

### 5.1 Fretboard engine (shared foundation)
- 6 strings × 0–22 frets in SVG, with tuning, capo and handedness applied everywhere
- Overlay modes: chord voicing, chord all-notes, scale full-neck, scale position box, ear-training targets, results heatmap
- Tap a note to play it. Drag across strings to strum. A string vibrates with a decaying sine animation while its note rings.
- Note labels in names, intervals or degrees, colored by interval

### 5.2 Chords
- **Index:** 12 roots × ~30 qualities (major, minor, 7, maj7, m7, sus2/4, add9, dim, aug, 6, 9, m7b5…), with a type-ahead filter
- **Chord page:**
  1. Hero: name in display serif, formula (1–3–5) and notes as interval chips
  2. Voicings: open, barre (E and A shapes), and CAGED positions up the neck, shown as a carousel of diagram cards with finger numbers. Each card has ▶ strum ↓/↑ and arpeggiate.
  3. All-notes view on the full neck
  4. Inversions and slash chords
  5. **Cross-links:** "In these keys" (with Roman numerals), "Scales that fit", "Try instead" (substitutions)
- **Voicings:** a hand-curated set for common chords, plus an algorithmic generator for the rest (max 4-fret span, playable fingering, root or inversion in the bass, ranked by ergonomics)

### 5.3 Scales
- **Index groups:** Essentials (major, natural minor, major and minor pentatonic, blues) · Modes (7) · Minor family (harmonic, melodic)
- **Scale page:** full-neck interval-colored view; position selector (5 pentatonic/CAGED boxes, 3-notes-per-string); ▶ ascending/descending with a moving playhead highlight; formula; harmonized chords (links to the key page); a "Chords that fit" list; a **drone toggle** (root note sustains) for practice

### 5.4 Keys & progressions
- **/keys:** an interactive circle of fifths dial (rotate or tap; relative minors on the inner ring). This is the hero component of the section.
- **Key page:**
  - Diatonic chord tiles (I ii iii IV V vi vii°) with function colors (tonic / subdominant / dominant). Tap to hear a chord. A toggle switches between triads and 7ths.
  - Scale shown on the neck, plus the relative minor and neighboring keys
  - Common progressions in this key, each one playable and loopable
  - "Go further": borrowed chords and secondary dominants
- **/progressions library:** ~30 classics (I–V–vi–IV, ii–V–I, 12-bar blues, vi–IV–I–V, I–vi–IV–V, Andalusian…), tagged by mood (anthemic, melancholy, bluesy, dreamy) and shown in Roman numerals so they transpose to any key
- **/write builder:**
  - Drag chords from the key's palette onto a bar timeline, set tempo and pick a strum pattern preset, then loop playback with the active chord's voicing highlighted on the neck
  - Transpose, plus a capo suggestion ("play G shapes, capo 2")
  - The full state is encoded in the URL, so sharing is just copying the link

### 5.5 Ear training
**Modes in MVP:**
1. **Strings:** hear an open string and pick E A D G B E. Levels go from 2 strings → all 6, and there's an optional "reference A first."
2. **Notes on the neck:** hear a note, then tap it on the fretboard. Scoring can be "any correct octave" or "exact position." Each round can be limited to a fret range or a string set.
3. **Intervals:** ascending, descending or harmonic, with a choosable interval set
4. **Chord quality:** major vs minor → plus dim/aug → 7th types

**Session UX:**
- Choose 10 / 20 / endless rounds. Space replays the sound; keys 1–6/1–9 answer.
- Instant feedback: a right answer gets a brass glow plus the answer revealed on the neck. A wrong answer plays both your answer and the correct one back-to-back so you hear the difference.
- **Adaptive:** a Leitner-style weighting brings up weak items more often
- **Results screen:** accuracy ring, plus a fretboard heatmap of the notes you missed (a signature visual)
- Daily streak and per-mode stats are kept in localStorage. The Home page shows a "Today's training" card.

---

## 6. Audio engine
- Tone.js Sampler, **sampled per string**, so a G on string 3 sounds different from the same G on string 4 (a premium detail). Samples every 3 semitones at 2 velocity layers. Two instruments: steel acoustic and clean electric.
- Strums are staggered 10–25ms per string, with direction-aware velocity humanization. Notes can ring out or be muted.
- Samples lazy-load on the first interaction, with an "unlock" on the first gesture (iOS). Encoded as OGG plus an MP3 fallback, ~3–5 MB per instrument, cached by a service worker.
- **Sample source (open item):** first verify the licenses of free libraries (e.g. the tonejs-instruments guitar sets) for web redistribution. If they're unclear, record our own DI + mic multi-samples (~60–80 files), which is also the best quality option.

---

## 7. Tech stack
- **Next.js (App Router) + TypeScript**, static generation for every chord, scale and key page; Vercel hosting
- **Tailwind CSS v4** driven by design tokens (`tokens.css`), **Radix** primitives (restyled), **Motion** (Framer) for animation, **cmdk** for ⌘K
- **@tonaljs/tonal** for theory data (chords, scales, keys, Roman numerals). Our own `lib/guitar` handles the fretboard mapping and voicing generation.
- **Zustand** (persist) for instrument settings and training stats
- **next/og** for dynamic OG images, JSON-LD, a sitemap, and canonical enharmonics (e.g. `/chords/a-sharp` → `/chords/b-flat` where that's conventional)
- Analytics: Plausible (privacy-friendly, no cookie banner)

**Proposed structure:**
```
src/app/…                       routes from §3
src/design/tokens.css           color, type, spacing, motion tokens
src/lib/theory/                 tonal wrappers, key/progression helpers
src/lib/guitar/                 tunings, fret↔note mapping, voicing generator, curated voicings
src/lib/audio/                  engine, sampler loader, strum/arpeggio, drone, scheduler
src/components/fretboard/       Fretboard, String, Fret, NoteDot, overlays
src/components/                 ChordDiagram, CircleOfFifths, ProgressionTimeline, CommandPalette…
src/features/train/             modes, adaptive scheduler, stats store, results heatmap
public/samples/{acoustic,electric}/
```

**SEO footprint:** ~360 chord pages, ~120 scale pages, 24 key pages and ~30 progression pages, all static.

---

## 8. Roadmap
- **Phase 0: Foundation.** Name and brand, tokens and type, the fretboard SVG artwork, the audio engine with samples, the instrument settings, the app shell with nav and ⌘K.
- **Phase 1: MVP.** Chords, Scales, Keys + circle of fifths, progression library + /write, the 4 ear-training modes, Home, SEO/OG, PWA install.
- **Phase 2.** Mic tuner (pitch detection), full tunings library plus a custom tuning editor, MIDI export from /write, progression ear training, chord identifier (tap frets → chord name).
- **Phase 3.** Optional accounts with cloud-synced progress, song-key finder, backing tracks, guided lessons/paths.

---

## 9. Verification
- **Unit (Vitest):** the theory engine (A major = A C# E, G major diatonic set, Roman-numeral transposition), the fret↔note mapping in every tuning and capo setting, voicing playability constraints, the training scheduler weighting
- **E2E (Playwright):**
  - ⌘K "am7" lands on `/chords/a/minor-7`
  - A chord strum puts the AudioContext into `running` state
  - A full 10-round training session reaches the results screen
  - A `/write` URL round-trips to an identical progression
  - Changing the tuning to Drop D updates the voicings
- **Visual regression** on the fretboard and diagram cards (light and dark)
- **Lighthouse** ≥ 95 on all categories; manual checks on iPhone Safari (audio unlock, silent switch) and Android Chrome
- **Design QA:** contrast audit of the interval colors, and a reduced-motion pass

## Open items
Domain for Fretwork · license check on the free sample library (own recordings later) · Wireframes approved: https://claude.ai/artifact/L1Unik9BmuYezYRvYCREG6
