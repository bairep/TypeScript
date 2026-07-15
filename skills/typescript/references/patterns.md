# Patterns: do / don't / when

Each pattern: what to do, what not to do, and **when it applies vs when it's overkill**. Aligned with Matt Pocock's Total TypeScript guidance; stance changes are recorded via [../UPDATING.md](../UPDATING.md).

## 1. Model states, not fields (discriminated unions)

```ts
// ❌ Bag of optionals — allows impossible states (loading with data, error with data…)
type PlayerState = { isLoading?: boolean; track?: Track; error?: Error };

// ✅ One state per variant; the discriminant narrows everything else
type PlayerState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "playing"; track: Track }
  | { status: "error"; error: Error };

switch (state.status) {
  case "playing": return state.track.title; // track is guaranteed here
}
```

**When**: any time two fields' validity depends on each other; API responses; state machines; reducer actions.
**Overkill when**: fields really are independent (a form with optional nickname).
**Exhaustiveness**: end switches with a `default` that assigns to `never` (`const _exhaustive: never = state`) so adding a variant breaks the build, not production.

## 2. Enum-likes: `as const` object, never `enum`

```ts
// ❌ enum — runtime artifact, odd assignability, banned by erasableSyntaxOnly
enum Volume { Low, High }

// ✅ derive the union from a const object
const VOLUME = { low: "low", high: "high" } as const;
type Volume = (typeof VOLUME)[keyof typeof VOLUME]; // "low" | "high"

// ✅ or skip the object entirely when you don't need runtime values
type Volume = "low" | "high";
```

**When**: always. Plain string unions when only the type matters; the `as const` object when you need to iterate values or attach a runtime lookup.
**Also banned** by the same rule: `namespace`, class parameter properties — TypeScript syntax should erase to JS.

## 3. `type` vs `interface`

Default to `type`. Use `interface extends` when modeling an object hierarchy — it's faster to check and gives better errors than chained `&` intersections. Never rely on declaration merging except when augmenting third-party/global types (that's its one job).

```ts
type TrackId = string & { readonly __brand: "TrackId" }; // type: unions, brands, functions, mapped
interface PlaylistBase { id: string; name: string }
interface SmartPlaylist extends PlaylistBase { rule: Rule } // interface: extends chains
```

## 4. Derive, don't duplicate

One source of truth; derive the rest. Duplicated shapes drift silently.

```ts
// ✅ value → type
const config = { retries: 3, baseUrl: "…" } as const;
type Config = typeof config;

// ✅ type → narrower types
type ConfigKey = keyof Config;               // "retries" | "baseUrl"
type Track = Playlist["tracks"][number];     // indexed access
type PlayResult = ReturnType<typeof play>;   // function-derived

// ✅ runtime schema → type (boundary data)
const TrackSchema = z.object({ id: z.string(), title: z.string() });
type Track = z.infer<typeof TrackSchema>;
```

**When**: whenever a shape already exists somewhere — value, schema, function, other type.
**Don't**: hand-write a type mirroring a zod schema, or re-declare a subset a mapped type (`Pick`, `Omit`, `Partial`) can express.

## 5. `satisfies` vs annotation vs `as`

```ts
// ❌ annotation widens — you lose the literal keys
const routes: Record<string, string> = { home: "/", play: "/play" };
routes.hom; // no error, typo compiles

// ✅ satisfies: constraint checked, inference kept
const routes = { home: "/", play: "/play" } satisfies Record<string, string>;
routes.home; // ✅ typed, typos are errors
```

- **Annotation** (`: T`) — function params, public API returns, empty containers (`const xs: Track[] = []`).
- **`satisfies`** — config objects and literals that must conform but stay precise.
- **`as`** — last resort at the edge of what TS can express (e.g. `as const` is fine; `as unknown as T` is a bug report waiting).
- **`!` (non-null)** — avoid; prefer narrowing. Acceptable only when an invariant guarantees presence and a comment says why.

## 6. Narrowing: `unknown` in, proof before use

```ts
// ✅ type predicate
const isTrack = (v: unknown): v is Track =>
  typeof v === "object" && v !== null && "id" in v && "title" in v;

// ✅ assertion function (throws instead of returning boolean)
function assertTrack(v: unknown): asserts v is Track {
  if (!isTrack(v)) throw new Error("not a Track");
}
```

**When**: hand-rolled predicates for cheap in-process checks; **schema parse (zod etc.) for anything crossing a real boundary** (network, storage, env) — predicates don't validate deeply.
**Don't**: `as Track` on JSON, `any` to silence the checker. `any` is tolerable only *inside* a generic function's body where TS loses the thread — never in a public signature.

## 7. Branded types — when primitives lie

```ts
type Brand<T, B extends string> = T & { readonly __brand: B };
type UserId = Brand<string, "UserId">;
type PlaylistId = Brand<string, "PlaylistId">;

const toUserId = (raw: string): UserId => raw as UserId; // one blessed constructor

declare function addTo(playlist: PlaylistId, user: UserId): void;
addTo(userId, playlistId); // ❌ swapped args now fail to compile
```

**When**: multiple same-primitive IDs travel together; values with a validation invariant (`ValidatedEmail`, `SanitizedHtml`) — brand at the validator, require the brand downstream.
**Overkill when**: one ID type in a small app; values that never cross a function boundary.

## 8. Generics — only when types relate

```ts
// ❌ generic that never relates anything
const log = <T>(x: T): void => console.log(x);      // just use unknown

// ✅ input relates to output
const first = <T>(xs: readonly T[]): T | undefined => xs[0];
```

- Start concrete; add the type parameter when a caller actually needs the relationship preserved.
- Constrain (`<T extends Track>`) instead of asserting inside.
- `NoInfer<T>` to stop one argument from steering inference.
- Overloads: last resort — prefer unions or generics; if you must, keep 2–3 and put the widest last.

## 9. Boundaries and errors

- Public API functions get **explicit return types** — inference there leaks internals and slows the checker.
- Accept `readonly T[]` / `Readonly<T>` params when you don't mutate — callers keep their guarantees.
- Expected, recoverable failures: return a discriminated result, don't throw. Throw for bugs and truly exceptional states.

```ts
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
declare function parsePlaylist(raw: unknown): Result<Playlist, ParseError>;
```

**Overkill when**: deep-internal helpers where an exception propagating to the boundary is exactly right; don't Result-ify every function. (On the Effect-TS stack, its error channel replaces hand-rolled Result.)

## 10. Template literal types — typed strings

```ts
type Route = `/${string}`;
type EventName = `track:${"play" | "pause" | "seek"}`;
```

**When**: string formats with structure (routes, event names, CSS units).
**Overkill**: reparsing complex grammars in the type system — if the conditional type needs its own tests, validate at runtime instead.

## 11. Modules and imports

- **Named exports only** — default exports rename themselves at every import site and break auto-import/refactors.
- `import type { X }` for type-only imports (`verbatimModuleSyntax` enforces it).
- No side-effectful module top-levels; a module's top level should only define.

## 12. Classes — rarely, and honestly

Prefer plain functions + plain data. A class earns its place when you genuinely need identity + encapsulated mutable state + methods (a connection pool, a player engine). Then: `#private` fields (not `private` keyword-only), `override` everywhere applicable, no parameter properties, and prefer `implements` over inheritance — composition first (see `codebase-design`).

## 13. Quick bans

| Never | Because | Instead |
|---|---|---|
| `any` in signatures | disables checking transitively | `unknown` + narrowing, or a generic |
| `enum`, `namespace` | non-erasable syntax | `as const` objects, modules |
| `Function`, `{}`, `Object` types | mean "anything callable"/"anything non-nullish" | explicit signatures, `Record<string, unknown>` |
| `@ts-ignore` | hides *all* errors on the line | `@ts-expect-error` (errors when the error disappears) + reason |
| default exports | unrefactorable, alias-prone | named exports |
| type assertions on boundary data | trusts the network | schema parse |
| duplicating a shape by hand | drift | derive (§4) |
