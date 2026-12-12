import { create } from "zustand";

type ToneModule = typeof import("tone");

/**
 * Fretwork audio engine.
 * - Tone.js is loaded lazily on the first user gesture (keeps it out of the initial bundle).
 * - Real acoustic guitar samples (every third semitone, pitch-shifted in between).
 * - Until the samples arrive, a plucked-string synth answers instantly so nothing is ever silent.
 * - We own the AudioContext. Browsers only let it start inside an activating gesture (pointerup,
 *   touchend, click, keydown; a finger's pointerdown does NOT count), so unlockAudio() is called
 *   synchronously from those events and before every sound, and nothing ever waits on it.
 * - When the page is hidden the whole engine is torn down (the context is closed), so nothing rings
 *   on in the background and a context the phone has disturbed is never reused. The next gesture
 *   builds a fresh one, re-using the already-decoded samples, so it is as good as a refresh.
 */

const SAMPLE_NOTES = ["E2", "G2", "A#2", "C#3", "E3", "G3", "A#3", "C#4", "E4", "G4", "A#4", "C#5"];
const fileFor = (n: string) => n.replace("#", "s") + ".mp3";

export const useAudioStatus = create<{ status: "idle" | "loading" | "ready" | "error"; droning: boolean }>(() => ({ status: "idle", droning: false }));

let Tone: ToneModule | null = null;
let sampler: import("tone").Sampler | null = null;
let samplerReady = false;
let plucks: import("tone").PluckSynth[] = [];
let pluckIdx = 0;
let drone: { stop: () => void } | null = null;
let droneToken = 0;
let booting: Promise<void> | null = null;
let volumeDb = -4;
let ctx: AudioContext | null = null;
let silentPlayed = false;
/** True once Tone has been pointed at `ctx` (until the next reset). */
let wired = false;
/** Bumped on every reset, so work started for an old context can tell it is stale. */
let generation = 0;
/** Everything built on the current context, disposed on reset. */
let graph: { dispose: () => unknown }[] = [];
/** Running playSequence() calls: cancel + onDone, so a reset can stop them and clear highlights. */
const sequences = new Set<{ cancel: () => void; done: () => void }>();

/** The one AudioContext the whole app uses (created on demand, synchronously). */
export function getAudioContext(): AudioContext | null {
  if (ctx || typeof window === "undefined") return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor({ latencyHint: "interactive" });
  return ctx;
}

export function audioRunning() {
  return ctx?.state === "running";
}

/**
 * Start (or restart) audio. Synchronous and cheap: call it inside any user gesture handler.
 * Safe to call repeatedly; it only does work while the context isn't running.
 */
export function unlockAudio() {
  const c = getAudioContext();
  if (!c) return;
  try {
    // iOS 17+: play through the silent switch, like a music app
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session && session.type !== "playback") session.type = "playback";
  } catch {}
  if (c.state !== "running") void c.resume().catch(() => {});
  if (!silentPlayed) {
    // a one-sample silent buffer started inside the gesture fully unlocks older iOS
    silentPlayed = true;
    try {
      const src = c.createBufferSource();
      src.buffer = c.createBuffer(1, 1, 22050);
      src.connect(c.destination);
      src.start(0);
    } catch {}
  }
}

const SAMPLE_BASE = "/samples/guitar-acoustic/";
let prefetched = false;
const downloads = new Map<string, Promise<ArrayBuffer>>();
let decoded: Promise<Record<string, AudioBuffer> | null> | null = null;

/** Download one sample once (shared by the idle prefetch and the decoder). */
function download(n: string, low = false): Promise<ArrayBuffer> {
  let p = downloads.get(n);
  if (!p) {
    p = fetch(SAMPLE_BASE + fileFor(n), low ? ({ priority: "low" } as RequestInit) : undefined).then((r) => {
      if (!r.ok) throw new Error(`sample ${n}: ${r.status}`);
      return r.arrayBuffer();
    });
    p.catch(() => downloads.delete(n));
    downloads.set(n, p);
  }
  return p;
}

/**
 * Decode the samples once, on an OfflineAudioContext that is never closed. AudioBuffers aren't
 * tied to a context, so every rebuilt engine re-uses them: no new download or decode.
 * Resolves null on failure (and lets a later call retry).
 */
function loadSampleBuffers() {
  if (decoded) return decoded;
  decoded = (async () => {
    const decoder = new OfflineAudioContext(1, 1, 44100);
    const entries = await Promise.all(
      SAMPLE_NOTES.map(async (n) => [n, await decoder.decodeAudioData(await download(n))] as const),
    );
    downloads.clear();
    return Object.fromEntries(entries);
  })().catch(() => {
    decoded = null;
    return null;
  });
  return decoded;
}

/**
 * Warm the HTTP cache with the guitar samples while the page is idle.
 * Plain fetches only: no AudioContext is created, so browsers don't warn about autoplay.
 * When the first tap builds the sampler, the files come from cache and decode almost at once.
 */
export function prefetchSamples() {
  if (prefetched || typeof window === "undefined") return;
  prefetched = true;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return;
  for (const n of SAMPLE_NOTES) download(n, true).catch(() => {});
}

/** Resolve when the samples are ready, or after `maxMs`, whichever comes first. */
function waitForSamples(maxMs = 900): Promise<void> {
  if (samplerReady) return Promise.resolve();
  return Promise.race([loadSampleBuffers().then(() => {}), new Promise<void>((r) => setTimeout(r, maxMs))]);
}

export function ensureAudio(): Promise<void> {
  if (booting) return booting;
  const gen = generation;
  useAudioStatus.setState({ status: "loading" });
  booting = (async () => {
    const T = await import("tone");
    Tone = T;
    const c = getAudioContext();
    if (gen !== generation || !c) return; // reset while Tone was loading
    T.setContext(c);
    wired = true;
    // No `await T.start()`: outside a gesture it can hang forever. unlockAudio() resumes the context.
    const limiter = new T.Limiter(-1).toDestination();
    const reverb = new T.Reverb({ decay: 2.2, preDelay: 0.01, wet: 0.13 }).connect(limiter);
    const bus = new T.Gain(1).connect(reverb);
    T.getDestination().volume.value = volumeDb;

    // Fallback voice for slow first visits: kept gentle so it can't clip into the limiter.
    const fallbackGain = new T.Gain(0.5).connect(bus);
    plucks = Array.from({ length: 8 }, () => new T.PluckSynth({ attackNoise: 0.5, dampening: 3600, resonance: 0.94 }).connect(fallbackGain));
    graph = [limiter, reverb, bus, fallbackGain, ...plucks];

    // The real guitar, from the shared decoded buffers (instant after the first time).
    void loadSampleBuffers().then((buffers) => {
      if (gen !== generation) return;
      if (!buffers) {
        useAudioStatus.setState({ status: "error" });
        return;
      }
      sampler = new T.Sampler({ urls: buffers, release: 1.4 }).connect(bus);
      graph.push(sampler);
      samplerReady = true;
      useAudioStatus.setState({ status: "ready" });
    });

    await reverb.ready;
  })();
  return booting;
}

/**
 * Tear the engine down: silence everything, close the context, and forget every node built on it.
 * The next gesture or sound builds a fresh engine (see unlockAudio / ensureAudio).
 */
export function resetAudio() {
  if (!ctx) return;
  generation++;
  for (const s of sequences) {
    s.cancel();
    s.done();
  }
  sequences.clear();
  drone = null; // its nodes die with the context
  useAudioStatus.setState({ status: "idle", droning: false });
  for (const node of graph) {
    try {
      node.dispose();
    } catch {}
  }
  graph = [];
  sampler = null;
  samplerReady = false;
  plucks = [];
  pluckIdx = 0;
  const old = ctx;
  const toneCtx = wired && Tone ? Tone.getContext() : null;
  if (toneCtx && toneCtx.rawContext === old) {
    try {
      toneCtx.dispose(); // stops Tone's ticker and closes the context
    } catch {}
  } else {
    void old.close().catch(() => {});
  }
  ctx = null;
  wired = false;
  booting = null;
  silentPlayed = false;
}

/** The page was hidden (app switch, lock screen, tab switch): stop all sound now. */
export function suspendForBackground() {
  resetAudio();
}

/** Boot audio, then give the real samples a short head start before the first note. */
async function ready() {
  unlockAudio();
  await ensureAudio();
  await waitForSamples();
}

/** Call from any pointer/keyboard handler; never blocks. */
export function warmUp() {
  void ensureAudio().catch(() => useAudioStatus.setState({ status: "error" }));
}

export function setVolume(linear: number) {
  volumeDb = linear <= 0 ? -60 : 20 * Math.log10(linear) - 4;
  if (Tone && wired) Tone.getDestination().volume.rampTo(volumeDb, 0.05);
}

function voice(midi: number, time: number, velocity: number, duration: number) {
  if (!Tone || !wired) return;
  if (samplerReady && sampler) {
    sampler.triggerAttackRelease(Tone.Frequency(midi, "midi").toFrequency(), duration, time, velocity);
  } else if (plucks.length) {
    const p = plucks[pluckIdx++ % plucks.length];
    p.triggerAttack(Tone.Frequency(midi, "midi").toFrequency(), time);
  }
}

export type PlayOptions = { delay?: number; velocity?: number; duration?: number };

export async function playNote(midi: number, opts: PlayOptions = {}) {
  unlockAudio(); // must run before the first await, while we're still inside the gesture
  await ready();
  const t = Tone!.now() + 0.01 + (opts.delay ?? 0);
  voice(midi, t, opts.velocity ?? 0.85, opts.duration ?? 2.6);
}

/** Strum: strings fire in order with a small human stagger. */
export async function strum(midis: number[], opts: { direction?: "down" | "up"; gap?: number; velocity?: number; delay?: number } = {}) {
  unlockAudio();
  await ready();
  const order = opts.direction === "up" ? [...midis].reverse() : midis;
  const gap = opts.gap ?? 0.024;
  const t0 = Tone!.now() + 0.01 + (opts.delay ?? 0);
  order.forEach((m, i) => {
    const jitter = (Math.random() - 0.5) * 0.006;
    const vel = (opts.velocity ?? 0.85) * (opts.direction === "up" ? 0.8 : 1) * (0.92 + Math.random() * 0.08);
    voice(m, t0 + i * gap + jitter, vel, 2.8);
  });
}

/**
 * Play notes one after another. `onStep(i)` fires in sync for UI highlights.
 * Returns a cancel function.
 */
export function playSequence(midis: number[], opts: { gap?: number; velocity?: number; onStep?: (i: number) => void; onDone?: () => void } = {}) {
  const gap = opts.gap ?? 0.28;
  const timers: ReturnType<typeof setTimeout>[] = [];
  let cancelled = false;
  const entry = {
    cancel: () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      sequences.delete(entry);
    },
    done: () => opts.onDone?.(),
  };
  sequences.add(entry);
  unlockAudio();
  void ready().then(() => {
    if (cancelled || !Tone) return;
    const t0 = Tone.now() + 0.05;
    midis.forEach((m, i) => {
      voice(m, t0 + i * gap, opts.velocity ?? 0.8, 1.6);
      timers.push(setTimeout(() => opts.onStep?.(i), 50 + i * gap * 1000));
    });
    timers.push(
      setTimeout(() => {
        sequences.delete(entry);
        opts.onDone?.();
      }, 50 + midis.length * gap * 1000 + 200),
    );
  });
  return entry.cancel;
}

/** A soft sustained root for practising scales against. */
export async function startDrone(midi: number) {
  unlockAudio();
  stopDrone();
  const token = ++droneToken;
  useAudioStatus.setState({ droning: true });
  await ensureAudio();
  // turned off, restarted, or the page was hidden while the engine was loading
  if (token !== droneToken || !useAudioStatus.getState().droning || !Tone || !wired) return;
  const T = Tone;
  const filter = new T.Filter(800, "lowpass").toDestination();
  const gain = new T.Gain(0).connect(filter);
  const oscs = [
    new T.Oscillator(T.Frequency(midi, "midi").toFrequency(), "triangle"),
    new T.Oscillator(T.Frequency(midi - 12, "midi").toFrequency(), "sine"),
    new T.Oscillator(T.Frequency(midi + 7, "midi").toFrequency(), "sine"),
  ];
  oscs.forEach((o, i) => {
    o.volume.value = i === 2 ? -14 : -4;
    o.connect(gain).start();
  });
  gain.gain.rampTo(0.12, 0.8);
  drone = {
    stop: () => {
      gain.gain.rampTo(0, 0.5);
      setTimeout(() => {
        oscs.forEach((o) => o.stop().dispose());
        gain.dispose();
        filter.dispose();
      }, 700);
    },
  };
}

export function stopDrone() {
  droneToken++;
  drone?.stop();
  drone = null;
  if (useAudioStatus.getState().droning) useAudioStatus.setState({ droning: false });
}
