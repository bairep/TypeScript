---
name: typescript
description: Opinionated, self-maintaining TypeScript standards aligned with Matt Pocock / Total TypeScript — current compiler state, tsconfig cheat sheets, do/don't patterns with when-to-use context, modular project layout, and kata-based training. Use when writing, reviewing, refactoring, or configuring TypeScript (any .ts/.tsx work, tsconfig.json, type errors, npm/pnpm TS packages), when authoring TypeScript katas or study material, or when asked to check/update TypeScript standards to the latest version.
---

# TypeScript

Write TypeScript the opinionated way: maximally strict, inference-first, types derived from single sources of truth, impossible states unrepresentable. Alignment source: Matt Pocock (Total TypeScript) + official TypeScript releases.

## Freshness check (do this first)

This skill is self-maintaining. Before relying on version-specific facts:

1. Glance at [VERSIONS.md](VERSIONS.md) — if `last-verified` is older than `max-age-days`, or the user asks to update/verify the skill, follow [UPDATING.md](UPDATING.md).
2. `node scripts/check-drift.mjs` checks npm for a newer TypeScript and staleness; exit 1 means drift — offer to run the update procedure.

Never present a version number or "latest" claim from memory — read VERSIONS.md or re-verify.

## Non-negotiables

1. **Maximum strictness.** `strict: true` plus `noUncheckedIndexedAccess` and `noImplicitOverride`. Full config: [references/tsconfig.md](references/tsconfig.md).
2. **Erasable syntax only.** No `enum`, no `namespace`, no class parameter properties — enforce with `erasableSyntaxOnly`. Enum-likes are `as const` objects with a derived union.
3. **Derive, don't duplicate.** One source of truth per shape; everything else uses `typeof`, `keyof`, indexed access, or schema inference (`z.infer`). Duplicated shapes drift.
4. **Model states, not fields.** Discriminated unions over bags of optional properties. If two fields can't be set together, the type must forbid it.
5. **`unknown` over `any`, always.** Narrow with type predicates, `instanceof`, `in`, or schema parsing. `any` is only acceptable inside a generic function's implementation where TS can't follow — never in a signature.
6. **Inference-first.** Let TS infer locals and most returns; annotate function parameters and public API boundaries. Prefer `satisfies` over annotations that widen, and over `as` everywhere.
7. **Validate at boundaries.** Data entering the system (HTTP, env, files, DB) is `unknown` until parsed by a runtime schema. Inside, trust the types.
8. **ESM, named exports, `import type`.** No default exports, no CommonJS in new code; `verbatimModuleSyntax` keeps type imports honest.
9. **Modular by design.** Small public surfaces per module, dependencies point inward, no barrel-file re-export webs, boundaries validated at the edges (patterns §7, §9). TS-specific layout and module boundaries: [references/project-layout.md](references/project-layout.md). This skill carries only the *TypeScript-specific* architecture; for agnostic principles defer to the design-principles skill, for module shape to `codebase-design`, and for the production stack to the `archetype-*` skills.
10. **Every rule has a when-not.** Patterns with context (when to use, when it's overkill) are in [references/patterns.md](references/patterns.md) — consult it before reaching for generics, branded types, or clever conditional types.

## Routing

| Task | Open |
|---|---|
| New/reviewed `tsconfig.json`, compiler flags, TS 6→7 migration | [references/tsconfig.md](references/tsconfig.md) |
| Writing or reviewing code — pattern do/don't, when-to-use | [references/patterns.md](references/patterns.md) |
| Project/monorepo structure, module boundaries, package.json exports | [references/project-layout.md](references/project-layout.md) |
| Katas, practice, cheat-sheet drilling, learning plans | [references/training.md](references/training.md) |
| Version facts, what's current, sources | [VERSIONS.md](VERSIONS.md) |
| Updating this skill to latest standards | [UPDATING.md](UPDATING.md) |

## Scope notes

- Stack-agnostic: applies to any TypeScript project. For the user's full Effect-TS/Cloudflare stack, the `archetype-*` skills govern; this skill still governs the TypeScript style inside it.
- Architecture split: this skill holds only the TypeScript-specific points (layout, module surfaces, boundary validation — [references/project-layout.md](references/project-layout.md)). Agnostic design principles are **not** duplicated here — they live in the dedicated design-principles skill (in development). Module-shape vocabulary: `codebase-design`. Production-stack architecture: `archetype-*`.
- Training in this repo follows the kata convention in [references/training.md](references/training.md).
