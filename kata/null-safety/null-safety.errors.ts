/* ============================================================================
   NULL-SAFETY — THE FAILURES (self-validating)

   Every block below is a real null / undefined bug that TypeScript catches at
   COMPILE time under `strict` + `noUncheckedIndexedAccess`. Each broken line is
   preceded by `@ts-expect-error`, which asserts "the next line MUST error".

   → If a line still errors, the directive is silently consumed (file compiles).
   → If a line STOPS erroring, tsc reports the directive as *unused* and this
     file fails to compile.

   So this file is its own test: `tsc` passing == "TypeScript catches all of
   these". The corrected versions live in ./null-safety.ts.

   Domain = the music-player "hero" types reused across the quick reference.
   Run:  npx tsc --strict --noUncheckedIndexedAccess --lib es2022,dom \
             --moduleDetection force null-safety.errors.ts
   ============================================================================ */

// ---------- Hero types (kept local so the file is a standalone module) ----------
interface Track {
  readonly id: string;
  title: string;
  artist: string;
  durationSeconds: number;
}

type PlaybackQuality = "low" | "standard" | "lossless";

// ============================================================================
// 1. INDEXED ACCESS — `noUncheckedIndexedAccess` makes arr[i] be `T | undefined`
// ============================================================================
const tracks: Track[] = [];

// @ts-expect-error 'tracks[0]' is possibly 'undefined' (2532)
tracks[0].title.toUpperCase();

// ============================================================================
// 2. Array.find() / .pop() / .at() return `T | undefined`
// ============================================================================
const found = tracks.find((t) => t.id === "t1");
// @ts-expect-error 'found' is possibly 'undefined' (18048)
found.title;

// ============================================================================
// 3. OPTIONAL PROPERTY — `?` means the value is `T | undefined`
// ============================================================================
interface PlayerOptions {
  volume?: number;
  quality?: PlaybackQuality;
}
const opts: PlayerOptions = {};
// @ts-expect-error 'opts.volume' is possibly 'undefined' (18048)
opts.volume.toFixed(2);

// ============================================================================
// 4. DOM / EXTERNAL LOOKUPS — `getElementById` returns `HTMLElement | null`
// ============================================================================
const el = document.getElementById("player");
// @ts-expect-error 'el' is possibly 'null' (18047)
el.classList.add("active");

// ============================================================================
// 5. Map.get() returns `V | undefined` — a hit is never guaranteed
// ============================================================================
const cache = new Map<string, Track>();
// @ts-expect-error Object is possibly 'undefined' (18048)
cache.get("t1").title;

// ============================================================================
// 6. THE `typeof null === "object"` TRAP (the JS-specific gotcha)
//    A bare object check does NOT exclude null — null pretends to be an object.
// ============================================================================
function describe(value: unknown): string {
  if (typeof value === "object") {
    // value is narrowed to `object | null` — NOT just `object`
    // @ts-expect-error 'value' is possibly 'null' (18047)
    return value.toString();
  }
  return String(value);
}

// ============================================================================
// 7. UNKNOWN DATA AT THE BOUNDARY — you must narrow before you touch it
// ============================================================================
function handleWebhook(input: unknown): string {
  // @ts-expect-error 'input' is of type 'unknown' (18046)
  return input.title;
}

// ============================================================================
// 8. NON-NULL ASSERTION `!` — it silences the compiler but NOT the runtime.
//    TypeScript trusts you; here we prove the danger a different way: `!`
//    only removes null/undefined, it can't invent a property that isn't there.
// ============================================================================
const maybeTrack = tracks.find((t) => t.id === "t1");
// @ts-expect-error Property 'name' does not exist on type 'Track' (2339)
maybeTrack!.name;

// ============================================================================
// 9. `undefined` vs `null` are DISTINCT — a `| null` type still rejects `undefined`
// ============================================================================
let current: Track | null = null;
// @ts-expect-error Type 'undefined' is not assignable to type 'Track | null' (2322)
current = undefined;

// ============================================================================
// 10. FUNCTION THAT MIGHT RETURN NOTHING — the `| undefined` is contagious
// ============================================================================
function firstArtist(list: Track[]): string {
  const first = list[0]; // Track | undefined (noUncheckedIndexedAccess)
  // @ts-expect-error 'first' is possibly 'undefined' (18048)
  return first.artist;
}

// Reference the values so `noUnusedLocals`-style setups stay quiet.
export { describe, handleWebhook, firstArtist, current, maybeTrack };
