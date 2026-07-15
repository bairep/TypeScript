# Verified state

Machine-read by `scripts/check-drift.mjs` — keep the three keys below on their own lines.

```
typescript-latest: 7.0.2
last-verified: 2026-07-15
max-age-days: 90
```

## Snapshot (as of 2026-07-15)

- **TypeScript 7.0 is GA** (released 2026-07-08): full native Go port of the compiler and language service. `npm install -D typescript` now installs 7.x. Typically 8–12x faster full builds; parallel type checking (`--checkers N`, default 4), parallel project-reference builds (`--builders N`).
- **TypeScript 6.x** was the bridge release (JS codebase, aligned defaults with 7). It remains the fallback for tools needing the programmatic API — Vue/MDX/Astro/Svelte/Angular template type-checking stays on 6.0 until the new API ships (expected 7.1). Side-by-side install: `typescript@npm:@typescript/typescript6` provides `tsc6`.
- **New defaults since 6.0** (explicit setting no longer required, but keep configs explicit): `strict: true`, `module: esnext`, `target: es2025`, `types: []`, `rootDir: .`, `noUncheckedSideEffectImports: true`. In 7.0 also `stableTypeOrdering` (always on).
- **Removed** (will not compile on 7): `target: es5`, `downlevelIteration`, `moduleResolution: classic/node/node10`, `module: amd/umd/systemjs/none`, `outFile`, `baseUrl` (fold prefixes into `paths` or use `#/` subpath imports), `esModuleInterop: false`, namespace `module` keyword.
- **Matt Pocock's tsconfig cheat sheet** (totaltypescript.com/tsconfig-cheat-sheet) verified this date; merged with TS 7 defaults in [references/tsconfig.md](references/tsconfig.md). His stances embedded in [references/patterns.md](references/patterns.md): enums considered harmful (`as const` instead), derive types, discriminated unions, `satisfies`, branded types, `interface extends` for object hierarchies / `type` otherwise.

## Primary sources

- npm registry: `https://registry.npmjs.org/typescript/latest` (authoritative for latest version)
- TypeScript release blog: `https://devblogs.microsoft.com/typescript/`
- Matt Pocock: `https://www.totaltypescript.com/articles`, `https://www.totaltypescript.com/tsconfig-cheat-sheet`, book *Total TypeScript* (O'Reilly), `https://www.aihero.dev/` (his AI-era material)

## Changelog

- 2026-07-15 — Skill created. Baseline: TS 7.0.2 GA, TS 6 flag removals, Matt's cheat sheet + enum/derive/satisfies guidance.
