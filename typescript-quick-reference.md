# TypeScript Quick Reference — The Modern Way

**Write "JavaScript with types": derive everything from one source of truth, make invalid states unrepresentable, and never lie to the compiler.**

**Why it matters:** These are the distilled rules from Matt Pocock's *Total TypeScript Essentials* (all 16 chapters), merged into one opinionated reference. Every rule has a do/don't example. The [full showcase classes](#the-showcase--every-concept-in-one-domain) at the bottom compile clean under `strict` + `noUncheckedIndexedAccess` on TS 7.x — and run unmodified under Node's type stripping.

**The one-line philosophy:** TypeScript exists for *tooling* (autocomplete, refactors, inline errors), not dogmatic strong typing. Stay close to JavaScript. Avoid TypeScript-only runtime features. Let inference do the work.

---

## TL;DR — The Rules

| # | Rule | Instead of |
|---|------|-----------|
| 1 | `as const` objects | `enum` |
| 2 | `unknown` + narrowing | `any` |
| 3 | Discriminated unions | Optional-property "bags" |
| 4 | Literal unions (`"a" \| "b"`) | wide `string` params |
| 5 | Annotate function params; infer variables | Annotating everything |
| 6 | `satisfies` for config objects | Variable annotations that erase inference |
| 7 | Derive with `keyof` / `typeof` / `T[K]` | Duplicating type definitions |
| 8 | `interface extends` | Intersections (`&`) for object hierarchies |
| 9 | `type` by default | `interface` everywhere |
| 10 | `Record<K, V>` | Index signatures |
| 11 | `as const` | `Object.freeze` |
| 12 | `#private` | `private` keyword (when runtime privacy matters) |
| 13 | `@ts-expect-error` (or targeted `as any`) | `@ts-ignore` / `@ts-nocheck` |
| 14 | `import type` | Plain imports for types |
| 15 | Regular `.ts` files for your types | `.d.ts` files as type storage |

---

## 1. Setup & tsconfig

**Start every project from this base. `strict` is non-negotiable.**

```jsonc
{
  "compilerOptions": {
    /* Base — always */
    "skipLibCheck": true,        // don't type-check node_modules declaration files
    "target": "es2022",
    "esModuleInterop": true,     // CJS/ESM interop; "should always be turned on"
    "allowJs": true,
    "resolveJsonModule": true,
    "moduleDetection": "force",  // every file is a module — kills global-scope surprises
    "isolatedModules": true,     // stay compatible with esbuild/swc single-file transpilers
    "verbatimModuleSyntax": true,// enforces `import type` (TS 5.0+)

    /* Strictness — always */
    "strict": true,
    "noUncheckedIndexedAccess": true, // arr[i] is T | undefined — catches real crashes

    /* Pick ONE module strategy: */
    // tsc transpiles your code (Node app / library):
    "module": "NodeNext", "outDir": "dist", "sourceMap": true,
    // OR a bundler transpiles (Vite, Next.js, esbuild...):
    // "module": "Preserve", "noEmit": true,

    /* Library only: */
    // "declaration": true,
    // monorepo library: "composite": true, "declarationMap": true,

    /* DOM code: */
    "lib": ["es2022", "dom", "dom.iterable"]
    // non-DOM: "lib": ["es2022"]
  }
}
```

**Why each strictness flag:**

- `strict: false` is "a fork of TypeScript" — zod, tRPC, redux-toolkit, and most StackOverflow answers assume it's on. Starting loose means never tightening.
- `noUncheckedIndexedAccess` is *not* included in `strict`. Without it, `tracks[3].toUpperCase()` compiles and crashes at runtime. With it, every indexed access is `T | undefined` and you must handle the miss.
- Author's line: go no stricter than `strict` + `noUncheckedIndexedAccess`. Optional extras: `noImplicitOverride` (recommended — see [Classes](#11-classes)), `noUnusedLocals`, `noFallthroughCasesInSwitch`.

**Pipeline rules:**

- Bundlers (Vite & co.) transpile but **do not type-check**. They'll happily ship type errors to production. Run `tsc` with `noEmit: true` as a linter — locally via `tsc --watch`, and as a **CI step that blocks merging**.
- Gitignore emitted `*.js` — `.ts` files are the source of truth.
- With `module: NodeNext`, import your own files with a `.js` extension (`import { x } from "./album.js"`) — TypeScript never rewrites import paths; you write what will run.
- Pin `typescript` in `package.json` so the whole team shares one version. Prefer `pnpm`.
- Multiple environments (client/server)? One `tsconfig.base.json` + `extends` per folder, and project references (`tsc -b`) to build all at once. Note: `extends` only inherits `compilerOptions`, **not** `include`/`exclude`.

---

## 2. Annotations & Inference

**Annotate function parameters. Let everything else infer.**

```ts
// ✅ Parameters ALWAYS need annotations — TypeScript can't infer them
const logAlbumInfo = (title: string, trackCount: number, isReleased: boolean) => {};

// ❌ Implicit any on every parameter (error 7006 under strict)
const logAlbumInfo = (title, trackCount, isReleased) => {};

// ✅ Variables: DON'T annotate — inference gives identical checking + autocomplete
const albumTitle = "Midnights";   // string (and "Midnights" since it's const)

// ❌ Noise that can only be wrong:
const albumTitle: string = "Midnights";
```

Exception: callback parameters *are* inferred from context — `items.map((item) => ...)` needs no annotation.

**Return types: infer by default, annotate to enforce a contract.** An explicit return type also restores excess-property checking inside callbacks (see [Weird Parts](#16-the-weird-parts--gotchas)).

```ts
// ✅ Async functions: annotate as Promise<T>, not T
async function fetchTrackCount(): Promise<number> {
  const response = await fetch("/api/data");
  const data = await response.json(); // json() returns any — the return type pins it
  return data;
}
```

**More parameter rules:**

```ts
// Optional parameter: `?` — becomes string | undefined inside
function concatName(first: string, last?: string) {}

// Default value: no `?`, no annotation — both are implied by the default
const format = (name: string, suffix = "Pocock") => `${name} ${suffix}`;
// ❌ (last?: string = "Pocock") — error 1015, never combine ? with a default

// Rest params are arrays
function getFormats(album: string, ...formats: string[]) {}

// Callbacks whose result you ignore: () => void, NEVER () => undefined
// (a callback returning string is assignable to () => void, not () => undefined)
const addClickListener = (listener: () => void) => document.addEventListener("click", listener);
```

**Tuples for fixed shapes — name the members:**

```ts
// ✅ exactly two numbers, indexed access returns number (not number | undefined)
const setRange = (range: [start: number, end: number]) => {};

// Optional member: `?`, not `| undefined` (which forces callers to pass undefined)
const goToLocation = (coords: [latitude: number, longitude: number, elevation?: number]) => {};
```

**Style calls:** `string[]` over `Array<string>` (it's what error messages print). Extract object types into named aliases — they document your domain. Share via `export`/`import`, optionally in `.types.ts` files.

---

## 3. Ban `any` — Use `unknown`

**`any` doesn't mean "any type" — it means "turn the type checker off here", and it spreads.**

> "`unknown` means 'I don't know what this is'. `any` means 'I don't care what this is'."

```ts
// ❌ any: the typo ships to production
const handleFormData = (e: any) => {
  e.preventDefault();
  const data = new FormData(e.terget); // "terget" — no error, runtime crash
};

// ✅ unknown: TypeScript refuses until you prove the type
const handleWebhook = (input: unknown) => {
  input.toUpperCase(); // Error 18046: 'input' is of type 'unknown'
  if (typeof input === "string") {
    input.toUpperCase(); // fine — narrowed
  }
};
```

- `unknown` is the **widest** type: everything is assignable *to* it, nothing is usable *from* it without narrowing. Perfect for webhooks, form data, `JSON.parse` results, `catch` variables.
- `never` is the **narrowest**: nothing is assignable to it (except `never`), but it's assignable to everything. You don't write it — it appears in errors and powers [exhaustiveness checks](#5-discriminated-unions).
- Annotating a `JSON.parse` result (`const user: User = JSON.parse(...)`) is **"type faith", not type safety** — `any` fits any annotation. Pin it to `unknown` and narrow (or use Zod for real validation).

```ts
const parsed: unknown = JSON.parse(raw); // then narrow before use
```

---

## 4. Unions, Literals & Narrowing

**Model "one of these exact values" with literal unions — never wide `string`.**

```ts
// ❌ accepts "up-right", "banana", anything
function move(direction: string, distance: number) {}

// ✅ errors on invalid values + autocomplete at every call site
type Direction = "up" | "down" | "left" | "right";
function move(direction: Direction, distance: number) {}
```

**Mental model — wide vs narrow:** `"small"` is narrower than `string`; a union is *wider* than its members. Narrow always fits where wide is expected, never the reverse. `unknown` sits at the top, `never` at the bottom.

**Narrowing is just runtime JavaScript that TypeScript reads:**

```ts
const getAlbumYear = (year: string | number) => {
  if (typeof year === "string") return `Released ${year.toUpperCase()}`;
  return `Released ${year.toFixed(0)}`;  // number here — string was eliminated
};
```

Your narrowing toolbox:

- `typeof x === "string"` — primitives. Beware: `typeof null === "object"` — always pair object checks with `x !== null`.
- **Truthiness** `if (x)` — but `""` and `0` are falsy; prefer `typeof` when they're valid values.
- `"key" in obj` — distinguish object shapes by their keys (better than adding fake `data?: undefined` members).
- `instanceof Error` — the canonical `catch` pattern:

```ts
try {
  somethingDangerous();
} catch (error) {          // error: unknown
  if (error instanceof Error) console.log(error.message);
  else throw error;        // rethrow non-Error throws — don't swallow them
}
```

- **Throw or early-return to narrow everything after the check:**

```ts
const appElement = document.getElementById("app"); // HTMLElement | null
if (!appElement) throw new Error("Could not find app element");
appElement; // HTMLElement from here on — and you get a real error message at runtime
```

- **Extract repeated checks into type predicates** — TypeScript infers `value is string[]` automatically:

```ts
const isArrayOfStrings = (value: unknown) =>
  Array.isArray(value) && value.every((item) => typeof item === "string");
```

**Deep-narrowing `unknown` by hand is a wall of `typeof`/`in`/`!== null` checks. That's the signal to reach for Zod** (or another schema validator) in real code.

---

## 4½. Null Safety — Killing the Billion-Dollar Mistake

**Tony Hoare called `null` his "billion-dollar mistake." Under `strict`, TypeScript turns "call `.title` on nothing → crash" from a 3 a.m. production page into a red squiggle at your desk.** Every example below uses the music-player [hero types](#the-showcase--every-concept-in-one-domain) and is compiled clean — the runnable files + a practice kata live in [`./null-safety/`](./null-safety).

### Why the type checker even helps here

With `strict` on, `null` and `undefined` are **their own types**, not silent members of every other type. So a value that *might* be absent has a type that *says so* — `Track | undefined`, `HTMLElement | null` — and TypeScript refuses to let you touch it until you've handled the absent case. The bug becomes unrepresentable.

```ts
// ❌ crashes at runtime: `find` returns Track | undefined
const track = tracks.find((t) => t.id === id);
return track.title; // Error 18048: 'track' is possibly 'undefined'

// ✅ handle the miss — early return NARROWS `track` to Track below
const track = tracks.find((t) => t.id === id);
if (!track) return `No track ${id}`;
return track.title; // Track — undefined eliminated
```

The most obvious guard is the literal one — **`x !== null`** (and `x !== undefined`, or `!= null` to catch both). Everything else is a more ergonomic shorthand for it.

### Why JS null is trickier than a Java NullPointerException

Java has **one** bottom value (`null`) and an NPE tells you exactly where you dereferenced it. JavaScript has **two** empty values with different meanings, plus coercion rules that hide them:

| Trap | Java | JavaScript / TypeScript |
|---|---|---|
| How many "nothing"s | one (`null`) | **two** — `null` (explicit absence) *and* `undefined` (never set / missing prop / no return) |
| `typeof` of the empty | n/a | **`typeof null === "object"`** — a 1995 bug, frozen forever. A bare object check lets `null` through. |
| Reading a missing property | throws NPE | returns `undefined` — **no throw**, the bug travels downstream until `undefined.foo` finally explodes far from the cause |
| Failure timing | at the deref, with a stack trace | often *later*, where the `undefined` is finally used — cause and crash are decoupled |
| `==` comparisons | strict | `null == undefined` is `true`; `0 == ""`… coercion soup. Use `===`, and `== null` *only* as the deliberate "either empty" idiom. |

Net: in JS the "nothing" is quieter and comes in two flavors, so it slips further before it crashes. TypeScript's job is to force the check back to the point of access — where Java's runtime would have thrown.

### Scenario: data of unknown shape arriving at a boundary

Webhooks, `JSON.parse`, `localStorage`, `fetch().json()`, form data — all arrive as data you *hope* is a `Track` but the compiler knows is `unknown`. Handle it gracefully in three moves:

1. **Type the boundary as `unknown`**, never `any` — `any` turns the checker off exactly where the data is least trustworthy ([§3](#3-ban-any--use-unknown)).
2. **Narrow with a type guard** that checks *every* field you'll read — object-ness, non-null, key presence, and each value's `typeof`.
3. **Fail loudly** (throw / early-return) when it doesn't match, so bad data can't leak inward.

```ts
// ❌ trusting unknown data
function ingest(raw: unknown): string {
  return raw.title; // Error 18046: 'raw' is of type 'unknown'
}

// ✅ prove it's a Track first (note the `raw !== null` — see the trap below)
function isTrack(value: unknown): value is Track {
  return (
    typeof value === "object" && value !== null &&
    "id" in value && typeof value.id === "string" &&
    "title" in value && typeof value.title === "string" &&
    "artist" in value && typeof value.artist === "string" &&
    "durationSeconds" in value && typeof value.durationSeconds === "number"
  );
}
function ingest(raw: unknown): string {
  if (!isTrack(raw)) throw new Error("Payload is not a Track");
  return raw.title; // Track — fully proven, safe to read
}
```

For anything real, a hand-written guard becomes a wall of checks — reach for **Zod** and let `schema.parse(raw)` do the narrowing *and* the throwing.

### The runtime null-check template

Types vanish at compile time. When data crosses a **trust boundary** (network, storage, `!`-asserted values, third-party code) you need a check that exists at *runtime* too — and, ideally, one that narrows the type afterward. This assertion function does both:

```ts
/** Throws on null/undefined; narrows `value` to NonNullable<T> afterward. */
function assertPresent<T>(
  value: T,
  message = "Expected value to be present",
): asserts value is NonNullable<T> {
  if (value === null || value === undefined) {
    throw new Error(message);
  }
}

// One call narrows the rest of the scope — no `if` nesting needed:
const track = tracks.find((t) => t.id === id);
assertPresent(track, `Track ${id} not found`);
track.artist.toUpperCase(); // Track — narrowed by the assertion

// Non-throwing sibling when a fallback is fine:
const withDefault = <T>(value: T | null | undefined, fallback: T): T => value ?? fallback;
```

Note `NonNullable<T>` strips *both* `null` and `undefined` — the same helper the standard library uses. `asserts value is …` is what makes the narrowing survive the call ([§13](#13-type-predicates-assertion-functions-overloads)).

### The tools, shortest to safest

```ts
tracks[0]?.title             // optional chaining — short-circuits to undefined if the left is null/undefined
tracks[0]?.title ?? "(none)" // nullish coalescing — default ONLY for null/undefined
if (track) { … }             // truthiness — broadest: excludes ALL falsy (`0`/`""`/`false`/`NaN`/null/undefined). Safe for objects, misfires on primitives
if (track != null) { … }     // loose `!= null` — the NULLISH check: excludes null AND undefined (and only those). This is what `?.` and `??` key off
if (track !== null) { … }    // strict — excludes ONLY null; `undefined` survives. Use only when null is the sole case (e.g. after `typeof === "object"`)
if (!track) return …         // early return — narrows the whole rest of the scope
assertPresent(track)         // runtime assertion — narrows AND fails loudly at boundaries
```

1. all objects are truthy. e.g. !{} is false
2. falsy = false, 0, -0, 0n, "", null, undefined, NaN
3. it always depends on the types
  - if type is an <u>object</u>, If type is Trak | undefined, then it's with a track (truthy) or undefined (falsy).
  - if type is primitive like number | undefined then a valid value of '0' will be falsy and you might not want that.


### Every gotcha, in one place

- **`typeof null === "object"`.** The signature JS trap. A bare `typeof x === "object"` narrows `unknown` to `object | null`, not `object` — always pair it with `&& x !== null`.
- **`??` vs `||`.** `||` defaults on *any falsy* value, so a valid `0`, `""`, or `false` gets clobbered. `volume || 1` turns a real volume of `0` into `1`; `volume ?? 1` keeps the `0`. Use `??` for "default when absent," `||` only for "default when falsy."
- **`noUncheckedIndexedAccess` is not in `strict`.** Without it `arr[i]` and `record[key]` are typed `T` and lie — `tracks[99].title` compiles and crashes. With it they're `T | undefined` and you must handle the miss. Turn it on ([§1](#1-setup--tsconfig)).
- **Non-null assertion `!`** removes `null | undefined` with zero runtime check — `params.get("id")!` compiles and crashes when the param is missing. It's `as` for null: a last resort, never on external data. It also *can't* invent a property — `x!.nope` still errors.
- **`null` ≠ `undefined` in the type system.** A `Track | null` variable rejects `undefined` (error 2322) and vice-versa. If both can occur, say so: `Track | null | undefined`.
- **Optional prop vs `| undefined`.** `quality?: Q` lets callers omit the key; `quality: Q | undefined` *forces* them to pass `undefined` explicitly. Prefer `?` for genuinely optional fields.
- **Missing return = `undefined`.** A function with a branch that falls off the end returns `undefined` on that path — the return type widens to `… | undefined` and infects callers.
- **`!== null` ≠ `!= null` ≠ truthy — three different guards.** Strict `x !== null` removes *only* `null`, so on a `T | undefined` type `undefined` survives and `x.foo` still errors. Loose `x != null` removes `null` **and** `undefined` (the "nullish" pair `?.` and `??` operate on) — and nothing else. Truthy `if (x)` removes those *plus* `0`/`""`/`false`/`NaN`. Match the guard to what your type can actually hold: `!= null` (or `!== undefined`) for a `| undefined` value, `!== null` only when `null` is the lone case.
- **Truthiness eats valid falsy values — and the gotcha lives in the *type*, not the guard.** `if (!x)` fires on all 7 falsy values (`false`, `0`, `-0`, `0n`, `""`, `null`, `undefined`, `NaN`), so it only misfires when `x`'s type can *hold* a falsy-but-valid value. Objects are always truthy → `if (!track)` on `Track | undefined` is **safe** (fires only for `undefined`). But `if (!count)` on `number | undefined` skips a legitimate `0`, and `if (!name)` skips `""`. Rule: bare truthiness is fine for object types; when the type includes `0`/`""`/`false`/`NaN`, guard with `=== undefined` / `!== null` instead.
- **`NaN` dodges both the type system and `??`.** TypeScript folds `NaN` into `number` — there's no `NaN` type, so nothing warns you. At runtime `NaN` is falsy (so `if (!x)` treats it as absent), yet **`??` passes it through** — `NaN ?? 1` is `NaN`, because `NaN` isn't null/undefined. And `NaN === NaN` is `false`, so never compare against it. Detect with **`Number.isNaN(x)`** (the global `isNaN()` coerces its argument — `isNaN("x")` is `true` — so prefer `Number.isNaN`). Parsed numbers and math on missing data are the usual sources.
- **`JSON.parse` returns `any`.** It fits any annotation — `const t: Track = JSON.parse(s)` is "type faith," not safety ([§3](#3-ban-any--use-unknown)). Pin it to `unknown` and narrow.
- **Optional chain short-circuits the whole chain.** `a?.b.c` is `undefined` if `a` is nullish — but if `a` exists and `a.b` is nullish, `.c` still throws. Put `?.` at *every* possibly-absent hop: `a?.b?.c`.

### Practice

The [`./null-safety/`](./null-safety) folder has three validated files plus a **kata** (`kata.ts`) — 8 broken exercises built on the hero types. Fix them until `tsc` is silent, no `any`/`!`/`@ts-ignore` allowed. Solutions in `kata.solution.ts`.

---

## 5. Discriminated Unions

**A type where everything is optional is a "bag of optionals" — it makes impossible states representable. Use a discriminant instead.**

```ts
// ❌ Bag of optionals: loading + error simultaneously? Compiler shrugs.
type State = {
  status: "loading" | "success" | "error";
  error?: string;
  data?: string;
};

// ✅ Each status carries exactly its own data
type State =
  | { status: "loading" }
  | { status: "error"; error: string }
  | { status: "success"; data: string };

const renderUI = (state: State) => {
  if (state.status === "error") {
    return `Error: ${state.error.toUpperCase()}`; // error is string — guaranteed present
  }
  // ...
};
```

**Handling rules:**

- **Don't destructure the discriminant at the parameter level** — `({ kind, ...shape })` severs the link TypeScript tracks. Keep the object whole; destructure *inside* the narrowed branch if you must.
- **`switch` on the discriminant** — you get case autocomplete, and a missing case shows up as `| undefined` leaking into the return type.
- **Force exhaustiveness with `never`:**

```ts
function assertNever(value: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`);
}

switch (state.status) {
  case "loading": return "…";
  case "error":   return state.error;
  case "success": return state.data;
  default:        return assertNever(state); // compile error the day someone adds a status
}
```

- **Discriminated tuples** survive destructuring (unlike objects):

```ts
type ApiResponse = ["error", string] | ["success", User[]];

const [status, value] = await fetchData();
if (status === "success") value; // User[] — the pair relationship is preserved
```

- Need a default member? Make the discriminant optional on it (`kind?: "circle"`) and check the *required*-discriminant members first.

---

## 6. Don't Use Enums — Use `as const`

**The flagship rule: enums are a pre-2015 TypeScript-only runtime feature. `as const` objects give you the same ergonomics in plain JavaScript.**

> "If enums, namespaces and class parameter properties were proposed today, they would not even be considered." — and: "If I were starting a project today, I would use `as const` instead of enums."

```ts
// ❌ DON'T: enum
enum AlbumStatus {
  NewRelease = "NEW_RELEASE",
  OnSale = "ON_SALE",
  StaffPick = "STAFF_PICK",
}

function logStatus(status: AlbumStatus) {}
logStatus(AlbumStatus.NewRelease); // must import + use the enum — raw strings rejected
```

```ts
// ✅ DO: as const object + two derived types
const ALBUM_STATUS = {
  NewRelease: "NEW_RELEASE",
  OnSale: "ON_SALE",
  StaffPick: "STAFF_PICK",
} as const;

type AlbumStatusKey = keyof typeof ALBUM_STATUS;                    // "NewRelease" | "OnSale" | "StaffPick"
type AlbumStatus = (typeof ALBUM_STATUS)[keyof typeof ALBUM_STATUS]; // "NEW_RELEASE" | "ON_SALE" | "STAFF_PICK"

function logStatus(status: AlbumStatus) {}

logStatus(ALBUM_STATUS.NewRelease); // ✅ works like an enum
logStatus("NEW_RELEASE");           // ✅ raw string ALSO works — structural typing
logStatus("NEW_CASSETTE");          // ❌ Error 2345 — still fully type-safe
```

**Why enums lose:**

- **Numeric enums are booby-trapped.** They compile to an object with *reverse mappings*: `Object.keys(AlbumStatus)` returns `["0","1","2","NewRelease","OnSale","StaffPick"]`. And plain numbers are assignable: `logStatus(0)` compiles.
- **String enums are nominal** — the only nominally-typed construct in TypeScript. Two identical enums are incompatible with each other.
- **String and numeric enums behave inconsistently** (reverse mapping, raw-value assignability) — a permanent source of confusion.
- **`const enum` is worse**: values are inlined at compile time; the TypeScript team itself recommends avoiding const enums in library code.
- Enums emit an IIFE — your output JavaScript no longer matches your source. Node's type stripping and `erasableSyntaxOnly` reject enums entirely.

**Alternatives, ranked:** plain literal union (`type AlbumStatus = "NEW_RELEASE" | "ON_SALE"`) when you don't need runtime values → `as const` POJO when you do → string enums only if your team already standardized on them (then be consistent — don't mix).

**The same applies to the other TS-only runtime features:**

- **Namespaces** → use ES modules (`import`/`export`). Only remaining legit use: type-world merging like `declare global` / augmenting `NodeJS.ProcessEnv`.
- **Class parameter properties** (`constructor(public value: number)`) → assign explicitly in the constructor body. The emitted JS should match what you wrote.

---

## 7. Deriving Types — One Source of Truth

**When two types must stay in sync, derive one from the other. The relationship is one-way: source changes ripple down, never up.**

Your derivation toolbox:

```ts
interface Album {
  title: string;
  artist: { name: string };
  releaseYear: number;
}

// keyof — keys as a union
type AlbumKey = keyof Album;                    // "title" | "artist" | "releaseYear"

// typeof — type from a runtime value (type-level typeof ≠ runtime typeof)
const albumSales = { "Kind of Blue": 5_000_000, "A Love Supreme": 1_000_000 };
type AlbumTitle = keyof typeof albumSales;      // "Kind of Blue" | "A Love Supreme"

// Indexed access — property types (dot notation does NOT work: Album.title ❌)
type ArtistName = Album["artist"]["name"];      // string
type SomeProps  = Album["title" | "releaseYear"]; // string | number — pass unions straight in
type AllValues  = Album[keyof Album];           // union of ALL value types

// as const array → union of members
const programModes = ["group", "announcement", "1on1"] as const;
type ProgramMode = (typeof programModes)[number]; // "group" | "announcement" | "1on1"
// ❌ not [keyof typeof programModes] — that drags in .length, .map, indices…

// Third-party functions that don't export their types
type QueryParams = Parameters<typeof makeQuery>;        // args as a tuple
type QueryOpts   = Parameters<typeof makeQuery>[1];     // one arg
type QueryReturn = ReturnType<typeof makeQuery>;
type User        = Awaited<ReturnType<typeof fetchUser>>; // unwrap the Promise
```

**Union surgery — `Exclude` / `Extract` (unions) vs `Omit` / `Pick` (objects):**

```ts
type AlbumState =
  | { type: "released"; releaseDate: string }
  | { type: "recording"; studio: string };

type Unreleased = Exclude<AlbumState, { type: "released" }>; // pattern-matches members out
type Recording  = Extract<AlbumState, { type: "recording" }>;
type Artist     = NonNullable<Album["artist"]>;              // strips null | undefined
```

| Helper | Works on | Does |
|---|---|---|
| `Exclude<U, M>` | unions | removes matching members |
| `Extract<U, M>` | unions | keeps matching members |
| `Omit<T, K>` | objects | removes properties |
| `Pick<T, K>` | objects | keeps properties |

**The judgment call — derive vs decouple:**

> "Are the two types so related that updates to one must ripple to the other? Derive. So unrelated that coupling them creates more work later? Decouple."

```ts
// ✅ Derive: an update payload IS the entity minus its id
type UserUpdate = Omit<User, "id">;

// ❌ Don't derive: a UI component's props from the DB type
type AvatarProps = Pick<User, "imageUrl" | "name">; // couples UI to the database layer
// ✅ Decouple: separate concerns, different reasons to change
type AvatarProps = { imageUrl: string; name: string };
```

Don't use `Parameters`/`ReturnType` on functions you own — write the type, export it, use it in the function. Derivation is for code you *don't* control. There is no `valueof` — types can't produce runtime values.

---

## 8. Objects: `type` vs `interface`, Record, Utility Types

**Default to `type`. Use `interface` when you need `extends`.**

- `type` can express anything (unions, primitives, tuples, objects); `interface` only object/function shapes.
- Interfaces **declaration-merge silently** — two same-named interfaces in scope combine without error. The author "lost hours" to this; `type` errors on duplicates.

**But for object hierarchies, `interface extends` beats intersections:**

```ts
// ❌ Intersection: incompatible props silently collapse to never (error only on use)
type User = User1 & User2; // age: never if User1.age: number and User2.age: string

// ✅ interface extends: loud error AT THE DEFINITION + cached = faster compiler
interface BaseEntity {
  id: string;
  createdAt: Date;
}
interface User extends BaseEntity {
  name: string;
  email: string;
}
interface Product extends BaseEntity {
  name: string;
  price: number;
}
```

**Dynamic keys — `Record` is the go-to:**

```ts
// ✅ Record: concise, supports literal-union keys (index signatures can't)
const albumAwards: Record<string, boolean> = {};
const configs: Record<"development" | "staging" | "production", Config> = { /* all 3 required */ };

// Known + dynamic keys together:
interface RequiredScores { math: number; english: number }
interface Scores extends RequiredScores { [subject: string]: number }

// Key of unknown flavor? PropertyKey = string | number | symbol (built-in)
const hasKey = (obj: object, key: PropertyKey) => obj.hasOwnProperty(key);

// "any object" parameter: Record<string, unknown> — NOT `object` (matches arrays/functions too), NOT `{}` (matches almost everything)
```

**Utility-type patterns:**

```ts
type PartialAlbum = Partial<Album>;              // all optional (one level deep only)
type RequiredAlbum = Required<Album>;            // all required (one level deep only)
type AlbumPreview = Pick<Album, "title" | "artist">;
type NewAlbum = Omit<Album, "id">;
const updateProduct = (id: number, patch: Partial<Omit<Product, "id">>) => {}; // the standard update-payload combo
```

**Two `Omit` traps:**

1. `Omit` accepts keys that don't exist (`Pick` errors). Want strictness? `type StrictOmit<T, K extends keyof T> = Omit<T, K>`.
2. `Omit`/`Pick` **don't distribute over unions** — they collapse the union to its common properties. Fix:

```ts
type DistributiveOmit<T, K extends PropertyKey> = T extends any ? Omit<T, K> : never;
type WithoutId = DistributiveOmit<Album | CollectorEdition | DigitalRelease, "id">; // stays a union
```

---

## 9. Mutability

**`const` everywhere. `readonly` on what shouldn't change. `as const` for config.**

```ts
// let widens; const infers the literal
let genre1 = "rock";        // string
const genre2 = "rock";      // "rock" — passes where "rock" | "country" is required

// Object properties widen even under const (the object is still mutable):
const attrs = { status: "on-sale" };            // { status: string } ❌ won't match a literal union
const attrs: AlbumAttributes = { status: "on-sale" }; // ✅ annotate…
updateStatus({ status: "on-sale" });                  // ✅ …or inline at the call site
```

**`as const`: deep, type-level, zero runtime cost — prefer it over `Object.freeze`:**

```ts
// ❌ Object.freeze: runtime cost, SHALLOW (nested props stay mutable + widened)
const shelf = Object.freeze({ entrance: { status: "on-sale" } });
shelf.entrance.status = "new-release"; // compiles! freeze is one level deep

// ✅ as const: deeply readonly, literal types, disappears at compile time
const shelf = {
  entrance: { status: "on-sale" },
  endCap: { status: "new-release" },
} as const;
shelf.entrance.status = "new-release"; // ❌ Cannot assign to 'status' — readonly
```

- ⚠️ **Never combine a variable annotation with `as const`** — the annotation wins and silently deletes the readonly/literal inference: `const x: Attrs = {...} as const` is mutable again.
- ⚠️ All of `readonly` / `Readonly<T>` / `as const` are **type-level only**. Runtime objects stay mutable. Only `Object.freeze` actually freezes (one level).

**Readonly arrays & tuples:**

```ts
// Parameters that must not mutate their input:
function printNames(names: readonly string[]) {
  names.push("John"); // ❌ push doesn't exist on readonly arrays
  names.map((n) => n.toUpperCase()); // ✅ non-mutating methods fine
}

// Use readonly tuples as much as possible:
type Coordinate = readonly [number, number];
dangerousFunction(myHouse); // ❌ can't pass readonly where number[] (mutable) is expected

// as const on returns = tuple inference instead of (Error | undefined)[] mush:
const fetchData = async () => {
  if (failed) return [new Error("nope")] as const;
  return [undefined, data] as const;
};
```

Mutable arrays assign to readonly parameters; readonly never assigns to mutable. Readonly spreads virally down the call stack — that's a feature.

---

## 10. Escape Hatches: `satisfies` vs `as` vs Annotation

**The mental model:** every `const x = value` does up to two jobs — **checking** (does the value fit a shape?) and **typing** (what type does `x` have afterward?). The three options differ only in which side supplies the answer:

| | No annotation | Annotation `: T` | `satisfies T` |
|---|---|---|---|
| **Who wins the type?** | the **value** | the **type** | the **value** |
| **Checked against `T`?** | ❌ no check | ✅ checked | ✅ checked |
| **Typo in the value caught?** | ❌ ships | ✅ error | ✅ error |
| **Literals preserved?** (`"GET"` vs `string`) | ✅ kept | ❌ widened to `T` | ✅ kept |
| **`keyof` still precise?** | ✅ exact keys | ❌ collapses (e.g. `string`) | ✅ exact keys |
| **Phantom keys rejected?** (`config.tpyo`) | ✅ error | ❌ **allowed** if `T` is wide | ✅ error |
| **What survives** | inference only | declaration only — inference discarded | inference **and** the check |

**Same value, three declarations, same two probes:**

```ts
type Route = { path: string; method: string };

// ── 1. No annotation ──────────── the VALUE's type wins, nothing checked
const inferred = { path: "/", mehtod: "GET" };
//                             ^^^^^^ typo ships — no shape to check against
inferred.path;    // ✅ string
inferred.method;  // ❌ error — but only because of the typo you never caught

// ── 2. Annotation ─────────────── the TYPE wins, inference discarded
const annotated: Route = { path: "/", method: "GET" };
//                          typo here WOULD error ✅
annotated.method; // string — TS forgot it was "GET"

// ── 3. satisfies ──────────────── checked like #2, typed like #1
const satisfied = { path: "/", method: "GET" } satisfies Route;
//                          typo here WOULD error ✅
satisfied.method; // "GET" — precise literal survives
```

**The trap the table's "phantom keys" row is about** — a wide annotation doesn't just widen, it invents members:

```ts
// ── Annotation: the Record type says ANY string key exists
const config: Record<string, number> = { retries: 3 };
config.retries; // number ✅
config.tpyo;    // number ✅✅ — NO error. The type won; the real keys are gone.

// ── satisfies: shape validated, real keys remembered
const config = { retries: 3 } satisfies Record<string, number>;
config.retries; // number ✅
config.tpyo;    // ❌ error — the value won; TS knows the one key it has
```

**One-line summary:** all three differ in *what type survives* —

- **No annotation** → value's type survives, **no check ran**.
- **Annotation** → declared type survives, **inference is lost**.
- **`satisfies`** → value's type survives **and** the check ran.

**Rule of thumb:**

- **Default: infer** (no annotation). Most values fully determine their own type.
- **`satisfies`: config objects you read from later.** You want conformance checking *without* losing precise keys/literals — like `QUALITY_CONFIG` in the showcase, where `as const satisfies Record<PlaybackQuality, QualityConfig>` proves all three qualities exist yet `QUALITY_CONFIG.lossless.codec` stays `"flac"`, not `string`.
- **Annotation: when you *want* the wider type** — the value will hold other members of a union later. Like `#state: PlayerState = { status: "idle" }` in `Playlist`: without the annotation, `#state` infers from the initializer and rejects `{ status: "playing", ... }` on reassignment.
- **`as`: "I know more than you."** A lie with no runtime effect — last resort, see below.

**The config-object endgame — `as const satisfies` (in that order; the reverse is a syntax error):**

```ts
const routes = {
  "/": { component: "Home" },
  "/about": { component: "About" },
} as const satisfies Record<string, { component: string }>;
// shape-checked + deeply readonly + literal types ("Home", not string)

type Route = keyof typeof routes; // "/" | "/about" — satisfies preserves keyof inference (an annotation would collapse it to string)
```

**When each escape hatch is legitimate:**

```ts
// as: TypeScript genuinely can't know (annotation and satisfies both fail here)
const element = document.getElementById("app") as HTMLElement;
const data = new FormData(e.target as HTMLFormElement); // most-specific assertion — NOT `as any`

// Empty-object-then-assign: annotation, not `as`
const scores: Record<string, number> = {};
scores.math = 95;

// Non-null assertion `!` = `as` minus null/undefined. One character, easy to miss — dangerous.
const id = searchParams.get("id")!; // crashes at runtime if absent
```

- `as` refuses unrelated conversions (`"Heroes" as number` errors) — but `as unknown as X` bypasses everything. Treat double-assertion as a red flag in review.
- **Error suppression, ranked:** targeted `as any` on the offending expression → `// @ts-expect-error` (self-cleaning: errors when the error is fixed) → `// @ts-ignore` (goes stale silently — avoid) → `// @ts-nocheck` (never).
- Directives suppress the *whole line* — a typo on that line gets suppressed too. `as any` on one expression doesn't.
- **Never suppress an error you don't understand.** "You're not saving time, you're borrowing it." If TypeScript fights a pattern, refactor to a pattern it understands — swim with the current.

---

## 11. Classes

**Classes are fine — just skip parameter properties, use runtime privacy, and mark overrides.** (See the full [`MediaCollection`/`Playlist` showcase](#the-showcase--every-concept-in-one-domain) below.)

```ts
class Album {
  // Annotate properties in the body — quick-to-read documentation
  readonly title: string;      // readonly: immutable after construction (type-level)
  #playCount = 0;              // #: truly private AT RUNTIME (private keyword is compile-time only)

  // ❌ constructor(public title: string) — parameter properties emit divergent JS; assign explicitly:
  constructor(opts: { title: string }) {
    this.title = opts.title;
  }

  // `this` return type = chaining
  play(): this {
    this.#playCount += 1;
    return this;
  }

  // getter without setter = readonly computed property
  get playCount(): number {
    return this.#playCount;
  }
}
```

**Inheritance & contracts:**

```ts
interface TrackStore {
  findById(id: string): Track | undefined;
}

abstract class MediaCollection<TItem> implements TrackStore { // implements = enforce the contract
  abstract describe(): string;   // abstract method: subclasses MUST implement
  /* shared implementation lives here — that's what abstract classes add over interfaces */
}

class Playlist extends MediaCollection<Track> {
  constructor(opts: PlaylistOpts) {
    super(opts);                 // required before touching `this`
  }

  override describe(): string {  // `override` errors if the base method is renamed
    return "…";
  }
}
```

- Turn on `noImplicitOverride` so forgetting `override` is an error.
- Access levels: `public` (default) → `protected` (subclasses) → `private` (compile-time only) → `#field` (runtime-enforced — prefer when privacy matters).
- Prefer arrow-function properties for methods that get detached (event handlers) — arrows bind `this` where *defined*, methods where *called*.
- Requiring `implements SomeInterface` is more common (and more flexible) than using a class itself as a type.
- `I`/`T` prefixes (`IAlbum`): only when a type's name collides with a class — not as a general convention.

---

## 11½. Scope & `this` — Arrow vs Regular Functions

**Regular functions ask "how was I *called*?" — arrow functions ask "where was I *defined*?" Pick the one whose question matches your problem.**

Two-line recap: a regular `function`/method binds `this` **dynamically**, at the call site (`obj.m()`, `fn.call(x)`, detached `fn()`). An arrow binds `this` **lexically** — captured from the enclosing scope the moment the definition executes; `call`/`apply`/`bind` can't rebind it. Every example below compiles under `strict` (validated on TS 7.x).

### Where lexical `this` wins

**1. Callbacks inside methods — the everyday case.** Every `setTimeout`, `forEach`, `map`, and promise chain inside a class method wants the *instance's* `this`. Arrows keep it; regular functions invent a new one:

```ts
class Playlist {
  #tracks: Track[] = [];
  name = "Road Trip";

  schedulePlayback() {
    this.#tracks.forEach((track, i) => {
      setTimeout(() => {
        console.log(`${this.name}: playing ${track.title}`); // ✅ this = the Playlist
      }, i * 1000);
    });
  }

  schedulePlaybackBroken() {
    this.#tracks.forEach(function (track) {
      console.log(`${this.name}: playing ${track.title}`);
      // ❌ Error 2683: 'this' implicitly has type 'any' — the function created its
      // OWN dynamic this, and forEach calls it with undefined
    });
  }
}
```

Before arrows, this needed `const self = this;` or `.bind(this)`. Arrows made the workaround the default behavior.

**2. Methods handed out by reference.** Detaching a method from its object severs the dot — dynamic `this` is gone at call time. An arrow *property* freezes `this` to the instance at construction:

```ts
class Player {
  #volume = 5;

  // ✅ arrow property: this locked to the instance when `new Player()` runs
  mute = (): void => {
    this.#volume = 0;
  };

  // ❌ method: this = whatever is left of the dot AT CALL TIME
  unmute(): void {
    this.#volume = 5;
  }
}

const player = new Player();
button.addEventListener("click", player.mute);   // ✅ works — this travels inside the arrow
button.addEventListener("click", player.unmute); // ❌ compiles, crashes at runtime — this is the button, not player
```

Partial compiler help: annotate the method as `unmute(this: Player)` and a *plain* detached call (`const f = player.unmute; f()`) becomes error 2684 — but the `addEventListener` overloads still accept it, so listener detachment stays a runtime bug. The arrow property is the fix, not the annotation.

### Why return an arrow that references `this`?

**To hand out a callback permanently tied to the instance that created it.** The pattern is **dynamic outside, lexical inside**: the *method's* call-site binding decides *which* instance; the returned arrow captures that decision forever — no `.bind`, no wrapper at every call site:

```ts
class VolumeControl {
  #volume = 5;

  // method (dynamic this) returning an arrow (lexical this):
  // `control.makeAdjuster(…)` runs with this = control — the arrow freezes that
  makeAdjuster(delta: number) {
    return () => {
      this.#volume = Math.max(0, Math.min(10, this.#volume + delta));
      return this.#volume;
    };
  }
}

const control = new VolumeControl();
const volumeUp = control.makeAdjuster(+1);
const volumeDown = control.makeAdjuster(-2);

// Pass them anywhere — setTimeout, event handlers, other modules.
// The instance rides along inside the closure:
[volumeUp, volumeUp, volumeDown].map((adjust) => adjust()); // [6, 7, 5]
```

This is how you build config-driven handlers (`makeAdjuster(+1)` for the up-button, `makeAdjuster(-1)` for down) without repeating `.bind(control)` per handler. Returning a regular function instead breaks the link:

```ts
makeAdjusterBroken(delta: number) {
  return function () {
    return this.volume + delta;
    // ❌ Error 2683 — a NEW dynamic this, decided by whoever eventually calls
    // the returned function (usually undefined). The instance is lost.
  };
}
```

### Where dynamic `this` wins

**1. Ordinary methods.** Called as `playlist.describe()`, dynamic binding does exactly what you want — and methods live once on the prototype, where `super` and `override` work. Don't convert every method to an arrow property.

**2. APIs that pass context through `this`.** Some APIs deliberately call your function with a useful `this` — only a regular function can receive it:

```ts
// DOM: this = the element the listener is attached to (typed by lib.dom)
button.addEventListener("click", function () {
  this.disabled = true; // ✅ this: HTMLButtonElement — supplied by the DOM
});

button.addEventListener("click", () => {
  this.disabled = true; // ❌ arrow captured the enclosing scope's this — the button is unreachable
});
```

**3. The `this` parameter — typing the dynamic binding.** Only regular functions can declare what `this` must be; TypeScript then checks every call site. This is the annotation arrows reject (error 2730) — they have no own `this` to describe:

```ts
interface Album { title: string; sales: number }

function sellAlbum(this: Album, count: number): number {
  this.sales += count;          // ✅ this typed as Album
  return this.sales;
}

const album: Album = { title: "Kind of Blue", sales: 0 };
sellAlbum.call(album, 5_000);        // ✅ checked
sellAlbum.call({ title: "x" }, 1);   // ❌ Error 2345 — missing 'sales'
sellAlbum(1);                        // ❌ Error 2684 — this context is void
```

### The decision table

| Situation | Use | Why |
|---|---|---|
| Callback inside a method (`setTimeout`, `map`, promises) | **arrow** | keeps the instance's `this` |
| Method passed by reference (listeners, React props) | **arrow property** | survives detachment |
| Producing instance-bound callbacks | **method returning an arrow** | dynamic picks the instance, lexical locks it in |
| Normal methods called as `obj.method()` | **regular method** | prototype-shared; `super`/`override` work |
| API that supplies `this` (DOM handlers, `this`-typed libs) | **regular function** + `this: T` | you *want* the call-site binding |
| Standalone helper that never touches `this` | either — arrow by convention | no `this` involved |

### Gotchas

- **Arrow properties cost memory and break `super`.** Each instance gets its own closure, and `super.method()` doesn't exist for them. Default to methods; switch to an arrow property only when the method gets detached.
- **An arrow in an object literal never means the object.** Object literals don't create scope — `{ play: () => this.title }` captures the *module's* `this`, not the object. Use method shorthand (`play() {…}`) instead.
- **`.bind(this)` is the pre-arrow spelling.** `button.addEventListener("click", player.unmute.bind(player))` also works — arrows are the modern, checkable version.

---

## 12. Generics — Type Functions & Generic Functions

**Precise vocabulary kills the confusion: there's no such thing as "a generic." There are *type parameters* (`<T>`), *type arguments* (`<number>`), and *generic types/functions/classes* (things that declare type parameters).**

**Generic types — DRY for type shapes:**

```ts
// Constraint (`extends`) + default (`= Error`) — the Result type every app wants:
type Result<TData, TError extends { message: string } = Error> =
  | { success: true; data: TData }
  | { success: false; error: TError };

const result = createRandomNumber(); // Result<number>
if (result.success) result.data;     // consumer MUST check before touching data
else result.error.message;           // a type-safe alternative to try/catch
```

- Name type parameters descriptively with a `T` prefix: `TData`, `TError`, `TArgs` — not alphabet soup.
- Constraints are **open**: `{ message: string; code: number }` satisfies `extends { message: string }`. Extra properties flow through.
- `extends` means four different things (generic constraint, class, interface, conditional type) — read by context.

**Generic functions — inference does the work:**

```ts
// ❌ any[] infects every caller — result is any
const getFirst = (arr: any[]) => arr[0];

// ✅ the type parameter must appear in the inputs to link input → output
const getFirst = <TMember>(arr: readonly TMember[]) => arr[0];
const n = getFirst([1, 2, 3]);       // number — no type argument needed
const s = getFirst(["a", "b"]);      // string

// Explicit type argument = override inference (useful for empty containers):
const createStringMap = <TValue = string>() => new Map<string, TValue>();
const numberMap = createStringMap<number>();

// Capture variadic args: TArgs extends any[] (unknown[] does NOT work here)
const withLogging =
  <TArgs extends any[], TResult>(fn: (...args: TArgs) => TResult) =>
  (...args: TArgs): TResult => {
    console.log("calling with", args);
    return fn(...args);
  };
```

- Unconstrained type params are treated as `unknown` inside the function — constrain (`<TObj extends { id: unknown }>`) to access properties.
- Debug inference by hovering the call site — the resolved type arguments show in the angle brackets.

**Template literal types — typed string formats:**

```ts
type PngFile = `${string}.png`;
type AbsoluteRoute = `/${string}`;
type ColorPalette = `${"red" | "blue" | "green"}-${100 | 500 | 900}`; // all 9 combos
type Getters = Capitalize<"name">; // "Name" — also Uppercase, Lowercase, Uncapitalize
```

**Mapped types — transform object shapes:**

```ts
type Nullable<T> = { [K in keyof T]?: T[K] | null };

// Key remapping with `as` (transforming keyof BEFORE mapping loses the original key):
type AttributeGetters = {
  [K in keyof Attributes as `get${Capitalize<K>}`]: () => Attributes[K];
};
// { getFirstName: () => string; getAge: () => number; ... }
```

**Conditional types** (`T extends X ? A : B`) — reserve for library/utility code:

```ts
type ToArray<T> = T extends any[] ? T : T[]; // don't double-wrap arrays
```

---

## 13. Type Predicates, Assertion Functions, Overloads

**Type predicates make reusable guards readable — but they're promises TypeScript takes on faith.**

```ts
function isAlbum(input: unknown): input is Album {
  return (
    typeof input === "object" && input !== null &&
    "id" in input && typeof input.id === "number" &&
    "title" in input && typeof input.title === "string"
  );
}
```

⚠️ If the checks don't match the predicate, TypeScript won't notice — **treat `is` as roughly as unsafe as `as` and `!`**. Check every property you claim.

**Assertion functions narrow by throwing — no `if` needed at the call site:**

```ts
function assertIsAdminUser(user: User | AdminUser): asserts user is AdminUser {
  if (!("roles" in user)) {
    throw new Error("User is not an admin");
  }
}

assertIsAdminUser(user);
user.roles; // AdminUser from here on
```

The `asserts` keyword is required — a bare `user is AdminUser` on a void function errors. Same trust caveat as predicates: `typeof x === "object"` alone lets `null` through (`typeof null === "object"`).

**Overloads: only for different argument *counts*. Same count, different types → union:**

```ts
// ✅ Overloads: 3 args or 1 object
function searchMusic(artist: string, genre: string, year: number): void;
function searchMusic(criteria: { artist: string; genre: string; year: number }): void;
function searchMusic(
  artistOrCriteria: string | { artist: string; genre: string; year: number },
  genre?: string,
  year?: number,
): void { /* implementation must satisfy ALL overloads */ }

// ✅ Same arity? A union is far less code:
function searchMusic(query: string | { artist: string; genre: string; year: number }): void {}
```

---

## 14. Modules & Declaration Files

**Every file is a module. Types travel through explicit imports.**

- `moduleDetection: "force"` — otherwise a file without `import`/`export` is a *script* polluting the global scope (classic symptom: `Cannot redeclare block-scoped variable 'name'`, fixed by a cargo-cult `export {}`).
- **`import type { Album } from "./album"`** for type-only imports — makes elision unambiguous (module side effects don't accidentally run or vanish). Mixed: `import { type Album, createAlbum }`. Enforce with `verbatimModuleSyntax`.
- **Don't store your types in `.d.ts` files.** `skipLibCheck` skips *all* declaration files — including yours — so mistakes go unchecked. Types live in regular `.ts` files.
- **Don't put your types in the global scope.** Implicit dependencies, naming collisions, painful refactors. Import explicitly.

**`declare` — typing what you don't control:**

```ts
// A script-tag global, scoped to one file:
declare const ALBUM_API: { getAlbumInfo(upc: string): Promise<Album> };

// Global from inside a module:
declare global {
  interface Window {
    DEBUG: { getState: () => { id: string } };
  }
}

// Untyped npm package or non-JS asset:
declare module "duration-utils" {
  export function formatDuration(seconds: number): string;
}
declare module "*.png" {
  const png: string;
  export default png;
}

// Typed env vars (augments @types/node via declaration merging):
declare namespace NodeJS {
  interface ProcessEnv {
    MY_ENV_VAR: string;
  }
}
```

Gotcha: inside a **module**, `declare module "express"` *augments* express; inside a **script** (no `export`), it *overrides* it completely. The presence of one `export {}` flips the behavior.

Missing library types? `pnpm i -D @types/<package>` (DefinitelyTyped). Declaration files are never checked against the JavaScript they describe — keep them honest.

---

## 15. The Weird Parts — Gotchas

**`{}` does not mean "empty object".** It means "anything except `null` | `undefined`" — strings, numbers, functions all assignable. Want a real object? `Record<string, unknown>`.

**Excess-property checks are a courtesy, not a guarantee.** They only fire on *inline object literals*:

```ts
const options = { url: "/", timeOut: 1000 };  // typo!
myFetch(options);                              // ✅ compiles — variable, no check
myFetch({ url: "/", timeOut: 1000 });          // ❌ error — inline literal, checked
```

Restore checking: annotate the variable (`const options: FetchOptions = ...`), use `satisfies`, or annotate the callback's return type (`(album): Album => ({...})`) — function returns skip the check too.

**`Object.keys` returns `string[]`, never `(keyof T)[]`** — object types are open (extra properties may exist at runtime). Your options:

```ts
Object.keys(user).forEach((key) => user[key as keyof typeof user]); // targeted, slightly unsafe
function printUser(obj: Record<string, unknown>) { /* loosen the index target */ }
Object.values(user).forEach(console.log);                            // sidestep keys entirely — nicest when possible
```

**Evolving `any`:** `let x;` and `const arr = []` start as `any` but *evolve* with each assignment/push. Cute, but prefer explicit types.

**Function assignability:** a callback may accept *fewer* parameters than declared — never more. So declare the fullest signature once (`(event, x, y, screenId) => void`), not a union of arities. `.map((item) => ...)` ignoring `index`/`array` is this rule in action.

**Unions of functions:** calling one requires an *intersection* of their parameter types; incompatible parameters intersect to `never` (escape with `as never` after verifying runtime safety — note `as any` doesn't work, `any` isn't assignable to `never`).

---

## 16. Workflow — Use the Language Server

- **Read multi-line errors bottom-up** — the last line is usually the root cause.
- **Hover everything** (variables, calls, errors). Hovering a generic call shows the inferred type arguments.
- `Cmd+.` Quick Fix: add missing imports, extract to constant/function. `F2` Rename Symbol beats find-and-replace — it's scope-aware across files.
- `Cmd+Click` Go to Definition — including into `lib.es5.d.ts` and library types; it's how you learn what's really there.
- **JSDoc `@param`/`@example` on exported functions** — hover docs for your team.
- IDE acting weird? Command Palette → **Restart TS Server**.
- The IDE only checks *open* files — `tsc --watch` checks the whole project.

---

## The Showcase — Every Concept in One Domain

**This code typechecks clean under `strict` + `noUncheckedIndexedAccess` + `noImplicitOverride` (TS 7.x) and runs unmodified under `node --experimental-strip-types` — because it's pure "JavaScript with types": no enums, no namespaces, no parameter properties.**

```ts
/* ============================================================
   A tiny music-player domain that touches every core concept.
   ============================================================ */

// ---------- 1. Enum replacement: `as const` object + derived types ----------
export const PLAYBACK_QUALITY = {
  Low: "low",
  Standard: "standard",
  Lossless: "lossless",
} as const;

export type PlaybackQuality =
  (typeof PLAYBACK_QUALITY)[keyof typeof PLAYBACK_QUALITY];
// => "low" | "standard" | "lossless"

// ---------- 2. Domain modeling: interface extends for object hierarchies ----------
interface BaseEntity {
  readonly id: string;
  readonly createdAt: Date;
}

export interface Track extends BaseEntity {
  title: string;
  artist: string;
  durationSeconds: number;
}

// ---------- 3. State modeling: discriminated union, never a "bag of optionals" ----------
export type PlayerState =
  | { status: "idle" }
  | { status: "playing"; track: Track; quality: PlaybackQuality }
  | { status: "paused"; track: Track; positionSeconds: number }
  | { status: "error"; error: Error };

// ---------- 4. Generic type with constraint + default: Result instead of try/catch ----------
export type Result<TData, TError extends { message: string } = Error> =
  | { success: true; data: TData }
  | { success: false; error: TError };

// ---------- 5. Config objects: `as const satisfies` = validation + literal inference ----------
type QualityConfig = {
  bitrateKbps: number;
  codec: string;
};

export const QUALITY_CONFIG = {
  low: { bitrateKbps: 96, codec: "aac" },
  standard: { bitrateKbps: 256, codec: "aac" },
  lossless: { bitrateKbps: 1411, codec: "flac" },
} as const satisfies Record<PlaybackQuality, QualityConfig>;

// ---------- 6. Deriving instead of duplicating ----------
export type KnownCodec = (typeof QUALITY_CONFIG)[PlaybackQuality]["codec"];
// => "aac" | "flac" — derived, updates automatically with QUALITY_CONFIG

// ---------- 7. Narrowing unknown: reusable type predicate ----------
export function isTrack(value: unknown): value is Track {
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

// ---------- 8. Assertion function: narrows by throwing ----------
export function assertIsTrack(value: unknown): asserts value is Track {
  if (!isTrack(value)) {
    throw new Error("Value is not a Track");
  }
}

// ---------- 9. Exhaustiveness helper: `never` catches unhandled union members ----------
function assertNever(value: never): never {
  throw new Error(`Unhandled case: ${JSON.stringify(value)}`);
}

// ---------- 10. Generic function: input type flows to output, no `any` ----------
export const uniqueBy = <TItem, TKey>(
  items: readonly TItem[],
  getKey: (item: TItem) => TKey,
): TItem[] => {
  const seen = new Set<TKey>();
  return items.filter((item) => {
    const key = getKey(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

/* ============================================================
   CLASSES
   ============================================================ */

// ---------- 11. Abstract generic base class ----------
export abstract class MediaCollection<TItem extends BaseEntity> {
  // readonly: set once in the constructor, immutable afterwards (type-level)
  readonly name: string;

  // #-prefix: truly private at RUNTIME, not just compile time
  #items: TItem[] = [];

  constructor(name: string) {
    this.name = name;
  }

  // getter: computed value, accessed like a property
  get size(): number {
    return this.#items.length;
  }

  // `this` return type enables chaining: collection.add(a).add(b)
  add(item: TItem): this {
    this.#items.push(item);
    return this;
  }

  findById(id: string): TItem | undefined {
    return this.#items.find((item) => item.id === id);
  }

  // protected + readonly array: subclasses can read, nobody can mutate
  protected get items(): readonly TItem[] {
    return this.#items;
  }

  // abstract method: every subclass MUST implement it
  abstract describe(): string;
}

// ---------- 12. Concrete subclass: extends, override, discriminated-union state ----------
export class Playlist extends MediaCollection<Track> {
  #state: PlayerState = { status: "idle" };

  // getter without a setter = readonly from the outside
  get state(): PlayerState {
    return this.#state;
  }

  // default parameter value — no `?` needed, type is inferred from the default
  play(
    trackId: string,
    quality: PlaybackQuality = PLAYBACK_QUALITY.Standard,
  ): Result<Track> {
    const track = this.findById(trackId);

    // early return narrows `track` to Track below this block
    if (!track) {
      const error = new Error(`Track not found: ${trackId}`);
      this.#state = { status: "error", error };
      return { success: false, error };
    }

    this.#state = { status: "playing", track, quality };
    return { success: true, data: track };
  }

  pause(positionSeconds: number): void {
    // narrowing on the discriminant gives access to `track`
    if (this.#state.status === "playing") {
      this.#state = { status: "paused", track: this.#state.track, positionSeconds };
    }
  }

  get totalDurationSeconds(): number {
    return this.items.reduce((sum, track) => sum + track.durationSeconds, 0);
  }

  // switch on the discriminant + assertNever = exhaustive handling
  describeState(): string {
    const state = this.#state;
    switch (state.status) {
      case "idle":
        return "Nothing playing";
      case "playing":
        return `Playing "${state.track.title}" at ${QUALITY_CONFIG[state.quality].bitrateKbps} kbps`;
      case "paused":
        return `Paused "${state.track.title}" at ${state.positionSeconds}s`;
      case "error":
        return `Error: ${state.error.message}`;
      default:
        return assertNever(state);
    }
  }

  // `override` errors if the base method is renamed or removed
  override describe(): string {
    return `Playlist "${this.name}" — ${this.size} tracks, ${this.totalDurationSeconds}s total`;
  }
}

// ---------- 13. implements: class must fulfil an interface contract ----------
export interface TrackImporter {
  import(raw: unknown): Result<Track>;
}

export class JsonTrackImporter implements TrackImporter {
  import(raw: unknown): Result<Track> {
    // `unknown` in, narrowing before use — never `any`
    if (typeof raw !== "string") {
      return { success: false, error: new Error("Expected a JSON string") };
    }

    try {
      const parsed: unknown = JSON.parse(raw); // JSON.parse returns any — pin it to unknown
      assertIsTrack(parsed);
      return { success: true, data: parsed };
    } catch (error) {
      // catch variables are `unknown`: narrow with instanceof, rethrow the rest
      if (error instanceof Error) {
        return { success: false, error };
      }
      throw error;
    }
  }
}

/* ============================================================
   USAGE — proves the types flow end to end
   ============================================================ */

const roadTripMix = new Playlist("Road Trip")
  .add({
    id: "t1",
    createdAt: new Date(),
    title: "Kind of Blue",
    artist: "Miles Davis",
    durationSeconds: 545,
  })
  .add({
    id: "t2",
    createdAt: new Date(),
    title: "A Love Supreme",
    artist: "John Coltrane",
    durationSeconds: 1920,
  });

const playResult = roadTripMix.play("t1", "lossless"); // raw literal works — structural typing

// Result forces handling both branches before touching `data`
if (playResult.success) {
  console.log(playResult.data.title.toUpperCase());
} else {
  console.error(playResult.error.message);
}

console.log(roadTripMix.describe());
console.log(roadTripMix.describeState());

const importer: TrackImporter = new JsonTrackImporter();
const imported = importer.import(
  '{"id":"t3","title":"Mingus Ah Um","artist":"Charles Mingus","durationSeconds":2280}',
);
```

### Walkthrough — where each rule lives in the code

**Enums → `as const` (§6):** `PLAYBACK_QUALITY` is the enum replacement. `PlaybackQuality` is derived with `(typeof PLAYBACK_QUALITY)[keyof typeof PLAYBACK_QUALITY]` — the exact pattern from [Deriving Types](#7-deriving-types--one-source-of-truth). Note the payoff at the call site: `roadTripMix.play("t1", "lossless")` passes a raw string (structural typing), while `PLAYBACK_QUALITY.Standard` works as the default value in `play()` — both styles coexist; an enum would force the second.

**Discriminated union (§5):** `PlayerState` has one member per player situation — `error` only exists on the `"error"` member, `positionSeconds` only on `"paused"`. `Playlist.describeState()` switches on `state.status` and closes with `assertNever(state)`: add a `"buffering"` member to `PlayerState` and this method stops compiling until you handle it. `Playlist.pause()` shows narrowing on the discriminant unlocking `this.#state.track`.

**`as const satisfies` (§10):** `QUALITY_CONFIG` is shape-checked against `Record<PlaybackQuality, QualityConfig>` (a typo'd key or a missing quality level errors), stays deeply readonly, and keeps literal values — which is why `KnownCodec` can derive `"aac" | "flac"` instead of `string`.

**`unknown` at the boundary (§3):** `JsonTrackImporter.import` takes `unknown`, pins `JSON.parse`'s `any` back to `unknown`, then narrows with `assertIsTrack` (§13). Its `catch` narrows with `instanceof Error` and **rethrows** what it can't identify. The `Result<Track>` return (§12) forces every caller — see `playResult` — to handle failure before touching `data`.

**Type predicate + assertion function (§13):** `isTrack` checks *every* property it claims (predicates are trusted, not verified). `assertIsTrack` wraps it with `asserts value is Track`, so one call narrows the rest of the scope.

**Classes done right (§11):** `MediaCollection<TItem extends BaseEntity>` is an abstract generic base: `readonly name` set explicitly in the constructor (no parameter properties), runtime-private `#items` exposed to subclasses only as `readonly TItem[]` (§9 — nobody can `.push` from outside), `add(): this` for chaining (see `roadTripMix`'s construction), and an `abstract describe()` contract. `Playlist` fulfils it with `override describe()` — rename the base method and the compiler flags the subclass. `JsonTrackImporter implements TrackImporter` shows interface contracts on classes.

**Generic function (§12):** `uniqueBy` links inputs to outputs through `TItem`/`TKey` — the `dedupedByArtist` call infers everything with zero annotations. Its `items: readonly TItem[]` parameter promises no mutation (§9).

---

## Sources

- Book (all 16 chapters): https://www.totaltypescript.com/books/total-typescript-essentials
- TSConfig cheat sheet: https://www.totaltypescript.com/tsconfig-cheat-sheet
- Why enums lose: https://www.totaltypescript.com/why-i-dont-like-typescript-enums

**The bottom line:** annotate the boundaries, infer the middle, derive from one source of truth, and keep the emitted JavaScript identical to what you wrote — minus the types.
