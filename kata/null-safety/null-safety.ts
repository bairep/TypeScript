/* ============================================================================
   NULL-SAFETY — THE FIXES (compiles clean)

   Each section here is the correct handling of the matching failure in
   ./null-safety.errors.ts. This whole file typechecks clean under
   `strict` + `noUncheckedIndexedAccess` — that's the proof the fixes work.

   Run:  npx tsc --strict --noUncheckedIndexedAccess --lib es2022,dom \
             --moduleDetection force --noEmit null-safety.ts
   ============================================================================ */

// ---------- Hero types (same as the errors file) ----------
interface Track {
  readonly id: string;
  title: string;
  artist: string;
  durationSeconds: number;
}

type PlaybackQuality = "low" | "standard" | "lossless";

const tracks: Track[] = [
  { id: "t1", title: "Kind of Blue", artist: "Miles Davis", durationSeconds: 545 },
];

// ============================================================================
// 1. INDEXED ACCESS — narrow, or use ?. + a fallback
// ============================================================================
const first = tracks[0]; // Track | undefined
if (first) {
  first.title.toUpperCase(); // Track here — undefined eliminated
}
// One-liner form: optional chain + nullish fallback
const firstTitle = tracks[0]?.title ?? "(empty playlist)";

// ============================================================================
// 2. Array.find() — guard the miss with an early return
// ============================================================================
function playFirstMatch(id: string): string {
  const found = tracks.find((t) => t.id === id);
  if (!found) return `No track with id ${id}`;
  return found.title; // Track from here on
}

// ============================================================================
// 3. OPTIONAL PROPERTY — supply a default with ??, or check first
// ============================================================================
interface PlayerOptions {
  volume?: number;
  quality?: PlaybackQuality;
}
function normalizeVolume(opts: PlayerOptions): string {
  // ?? fills in ONLY for null/undefined (not for a legit 0 — see the gotchas)
  const volume = opts.volume ?? 1;
  return volume.toFixed(2);
}

// ============================================================================
// 4. DOM / EXTERNAL LOOKUPS — throw or early-return to narrow away null
// ============================================================================
function activatePlayer(): void {
  const el = document.getElementById("player");
  if (!el) throw new Error("Could not find #player element");
  el.classList.add("active"); // HTMLElement — null gone, real error if truly missing
}

// ============================================================================
// 5. Map.get() — handle the cache miss
// ============================================================================
const cache = new Map<string, Track>();
function titleFromCache(id: string): string | undefined {
  const hit = cache.get(id);
  return hit?.title; // string | undefined — the miss is modeled, not ignored
}

// ============================================================================
// 6. THE `typeof null` TRAP — ALWAYS pair an object check with `!== null`
// ============================================================================
function describe(value: unknown): string {
  if (typeof value === "object" && value !== null) {
    return value.toString(); // object (non-null) — safe
  }
  return String(value);
}

// ============================================================================
// 7. UNKNOWN DATA AT THE BOUNDARY — narrow with a type guard before use
// ============================================================================
function isTrack(value: unknown): value is Track {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "title" in value &&
    typeof value.title === "string" &&
    "artist" in value &&
    typeof value.artist === "string" &&
    "durationSeconds" in value &&
    typeof value.durationSeconds === "number"
  );
}
function handleWebhook(input: unknown): string {
  if (!isTrack(input)) throw new Error("Payload is not a Track");
  return input.title; // Track — fully proven
}

// ============================================================================
// 8. NON-NULL ASSERTION `!` — legitimate ONLY when YOU know more than TS can.
//    Prefer a guard; reach for `!` sparingly and never on external data.
// ============================================================================
function assertActivePlayer(): HTMLElement {
  // We just created it in this scope; the guard is the honest version:
  const el = document.getElementById("player");
  if (!el) throw new Error("Player missing");
  return el;
}

// ============================================================================
// 9. `undefined` vs `null` — allow both explicitly if both can occur
// ============================================================================
let current: Track | null | undefined;
current = null;
current = undefined;
current = tracks[0];

// ============================================================================
// 10. RUNTIME NULL-CHECK TEMPLATE — the reusable assertion guard.
//     Types vanish at runtime; when data crosses a trust boundary you need a
//     RUNTIME check too. This one narrows the type AND fails loudly.
// ============================================================================

/** Throws if `value` is null/undefined; narrows it to NonNullable afterwards. */
function assertPresent<T>(
  value: T,
  message = "Expected value to be present",
): asserts value is NonNullable<T> {
  if (value === null || value === undefined) {
    throw new Error(message);
  }
}

/** Non-throwing variant: returns a fallback for null/undefined. */
function withDefault<T>(value: T | null | undefined, fallback: T): T {
  return value ?? fallback;
}

// Usage — one call narrows the rest of the scope:
function loudestArtist(id: string): string {
  const track = tracks.find((t) => t.id === id);
  assertPresent(track, `Track ${id} not found`);
  return track.artist.toUpperCase(); // Track — narrowed by the assertion
}

const safeVolume = withDefault<number>(undefined, 1); // 1

export {
  firstTitle,
  playFirstMatch,
  normalizeVolume,
  activatePlayer,
  titleFromCache,
  describe,
  handleWebhook,
  assertActivePlayer,
  current,
  assertPresent,
  withDefault,
  loudestArtist,
  safeVolume,
  isTrack,
};
