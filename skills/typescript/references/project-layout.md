# Project layout & modularity

The TypeScript-specific *how* of a modular layout: dependency direction, colocation, boundaries, module surfaces. For the agnostic *why*, see the design-principles skill (in development); for single-module shape (depth, seams, adapters), `codebase-design`; for the user's production stack (Effect-TS/Hono/SvelteKit), the `archetype-*` skills.

## Single package

```
my-app/
├── src/
│   ├── playback/            # feature/domain folders — screaming architecture
│   │   ├── player.ts        # the module: small exported surface
│   │   ├── player.test.ts   # tests colocated
│   │   └── internal/        # not imported outside playback/
│   ├── library/
│   │   ├── playlist.ts
│   │   └── playlist.test.ts
│   ├── shared/              # only things ≥2 features need; depends on nothing above it
│   │   └── result.ts
│   └── main.ts              # imperative shell: wiring, I/O, entry point
├── package.json
└── tsconfig.json
```

Rules:

- **Feature folders, not kind folders.** No top-level `types/`, `utils/`, `helpers/` dumping grounds. A type lives next to the code that owns it; `shared/` is earned by a second consumer, not anticipated.
- **One public surface per feature.** Other features import `playback/player.ts` (or the folder's single entry), never `playback/internal/*`. Enforce with ESLint (`import/no-internal-modules` or `boundaries` plugin) in larger repos.
- **Dependency direction**: `features → shared`, `main.ts → features`. Features never import each other sideways — extract shared code downward. `main.ts` is the imperative shell (I/O, wiring); features hold the pure decision logic.
- **No barrel-file webs.** An `index.ts` re-exporting everything invites cycles, kills tree-shaking, and slows the checker. A single deliberate entry point for a *package* is fine; a barrel in every folder is not.
- **Types flow with code.** Export types from the module that owns the concept; a global `types.ts` becomes an everything-depends-on-everything hub.

## Internal path aliases

Prefer relative imports within a feature. Across the app, if paths get deep, use **`#/` subpath imports** declared in package.json (Node-native, TS 6+ understands them) over `paths` aliases:

```jsonc
// package.json
{ "imports": { "#/*": "./src/*" } }
```

`paths`-only aliases (`@/utils`) are a tsconfig fiction the runtime can't see — they require bundler cooperation and hide dependency direction.

## Monorepo (pnpm workspaces)

```
repo/
├── packages/
│   ├── domain/        # pure core: types, schemas, logic — depends on nothing internal
│   ├── adapters-db/   # depends on domain
│   └── app/           # shell: depends on domain + adapters
├── pnpm-workspace.yaml
├── tsconfig.base.json # shared flags; each package extends it
└── tsconfig.json      # references only
```

- Real module boundaries = real packages. `workspace:*` dependencies make the import graph explicit and cycle-free (pnpm refuses cycles).
- Boundary contracts (schemas) live in `domain` (or a dedicated `contracts` package) — both sides of every boundary import the same schema and derive types from it (`z.infer`), never re-declare.
- Project references + `composite: true` per package (see [tsconfig.md](tsconfig.md)); TS 7 builds them in parallel.
- Each package: `"exports"` map with explicit entry points — deep imports into another package's `src/` are a boundary violation.

## Where things go — quick answers

| Thing | Location |
|---|---|
| A type used by one function | same file, above the function |
| A type shared within a feature | the feature's public module |
| A schema for an API boundary | `domain`/`contracts` package (monorepo) or `shared/` (single) — types derived, not duplicated |
| Test | `foo.test.ts` next to `foo.ts` |
| Test helpers/fixtures | `feature/testing.ts`, imported only by tests |
| Env/config parsing | one module in the shell (`config.ts`), schema-validated once at startup; everything else imports the parsed result |
| Third-party type augmentation | `types/<lib>.d.ts` at package root, `include`d — the one legit declaration-merging site |
