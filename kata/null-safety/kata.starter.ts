/* ============================================================================
   KATA — FIX THE NULL / UNDEFINED ERRORS

   This file does NOT compile. It contains 8 real null-safety bugs, all built on
   the music-player "hero" types used throughout the quick reference. Your job:
   make `tsc` pass WITHOUT weakening the config and WITHOUT using `any`, `!`,
   `@ts-ignore`, or `as` to bury the problem. Narrow, guard, default — like the
   fixes in ./null-safety.ts.

   Run the checker:
     npx tsc --strict --noUncheckedIndexedAccess --lib es2022,dom \
         --moduleDetection force --noEmit kata.ts

   Green = solved. Compare with ./kata.solution.ts only after you've tried.
   Expected: 7 compile errors (TODO 1–7) + 1 logic bug that compiles but
   misbehaves at runtime (TODO 8, the `||` vs `??` trap).
   ============================================================================ */

interface Track {
  readonly id: string;
  title: string;
  artist: string;
  durationSeconds: number;
}

type PlaybackQuality = "low" | "standard" | "lossless";

const QUALITY_BITRATE = {
  low: 96,
  standard: 256,
  lossless: 1411,
} as const satisfies Record<PlaybackQuality, number>;

const library: Track[] = [
  { id: "t1", title: "Kind of Blue", artist: "Miles Davis", durationSeconds: 545 },
  { id: "t2", title: "A Love Supreme", artist: "John Coltrane", durationSeconds: 1920 },
];

// TODO 1: indexed access is `Track | undefined`. Make the title safe.
export function headlineTitle(): string {
  return library[0].title.toUpperCase();
}

// TODO 2: `.find` can miss. Handle the "not found" case.
export function durationOf(id: string): number {
  const track = library.find((t) => t.id === id);
  return track.durationSeconds;
}

// TODO 3: optional property is `number | undefined`. Give it a sane default.
interface StreamOptions {
  quality?: PlaybackQuality;
}
export function bitrateFor(opts: StreamOptions): number {
  return QUALITY_BITRATE[opts.quality];
}

// TODO 4: `getElementById` returns `HTMLElement | null`. Narrow it.
export function showNowPlaying(text: string): void {
  const banner = document.getElementById("now-playing");
  banner.textContent = text;
}

// TODO 5: Map.get() returns `Track | undefined`. Model the cache miss.
const recentlyPlayed = new Map<string, Track>();
export function lastArtist(id: string): string {
  return recentlyPlayed.get(id).artist;
}

// TODO 6: the `typeof null === "object"` trap — this guard lets null through.
export function labelOf(value: unknown): string {
  if (typeof value === "object") {
    return value.toString();
  }
  return String(value);
}

// TODO 7: unknown boundary data. Narrow before you read `.title`.
export function ingest(raw: unknown): string {
  return raw.title;
}

// TODO 8: `??` vs `||` — a volume of 0 is valid and must be preserved.
//         Fix so `resolveVolume(0)` returns 0, not the default 1.
export function resolveVolume(volume: number | undefined): number {
  return volume || 1;
}
