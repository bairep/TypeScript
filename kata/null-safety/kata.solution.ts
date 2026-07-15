/* ============================================================================
   KATA — SOLUTION (compiles clean)

   The fixed version of ./kata.ts. Every bug is closed by narrowing, guarding,
   or defaulting — no `any`, no `!`, no `@ts-ignore`, no config weakening.

   Verify:  npx tsc --strict --noUncheckedIndexedAccess --lib es2022,dom \
                --moduleDetection force --noEmit kata.solution.ts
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

// FIX 1: optional chain + nullish fallback covers the empty-library case.
export function headlineTitle(): string {
  return library[0]?.title.toUpperCase() ?? "(no tracks)";
}

// FIX 2: early return narrows `track` to Track for the rest of the function.
export function durationOf(id: string): number {
  const track = library.find((t) => t.id === id);
  if (!track) return 0;
  return track.durationSeconds;
}

// FIX 3: default the optional discriminant before indexing.
interface StreamOptions {
  quality?: PlaybackQuality;
}
export function bitrateFor(opts: StreamOptions): number {
  const quality = opts.quality ?? "standard";
  return QUALITY_BITRATE[quality];
}

// FIX 4: throw on the null so the rest of the scope is HTMLElement.
export function showNowPlaying(text: string): void {
  const banner = document.getElementById("now-playing");
  if (!banner) throw new Error("Missing #now-playing element");
  banner.textContent = text;
}

// FIX 5: model the cache miss by returning `string | undefined`.
const recentlyPlayed = new Map<string, Track>();
export function lastArtist(id: string): string | undefined {
  return recentlyPlayed.get(id)?.artist;
}

// FIX 6: pair the object check with `!== null` — null is a typeof "object".
export function labelOf(value: unknown): string {
  if (typeof value === "object" && value !== null) {
    return value.toString();
  }
  return String(value);
}

// FIX 7: narrow unknown with an inline guard before reading `.title`.
export function ingest(raw: unknown): string {
  if (
    typeof raw === "object" &&
    raw !== null &&
    "title" in raw &&
    typeof raw.title === "string"
  ) {
    return raw.title;
  }
  throw new Error("Payload has no string title");
}

// FIX 8: `??` only defaults null/undefined, so a valid 0 is preserved.
export function resolveVolume(volume: number | undefined): number {
  return volume ?? 1;
}
