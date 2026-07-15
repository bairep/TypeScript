# Training: katas & cheat sheets

How to practice TypeScript and author training material. In the learning repo (`~/learning/Typescript`), this convention is already in use (`null-safety/`, `scope/`).

## Practice loop

1. **Pick one concept** you got wrong or hesitated on (from real work, a review, or [patterns.md](patterns.md)).
2. **Author or run a kata** on it (below). Fixing broken code beats reading about it.
3. **Verify**: `pnpm check` clean, then explain the fix out loud in one sentence. If the sentence needs "and", the kata covered two concepts — split it.
4. **Record the lesson** in the Obsidian vault via the `vault-brain` skill (lessons live under `lessons/`).

For multi-session guided learning of a big topic, use the `/teach` skill with the kata directory as its workspace.

## Kata authoring convention

Each kata is a self-contained top-level directory:

| File | Role |
|---|---|
| `<topic>.errors.ts` | Every bug, each under `// @ts-expect-error` — file compiles **clean**, so it's a self-validating regression test. (The error-code number in the comment is for humans; TS only checks that *some* error occurs on the next line.) |
| `<topic>.ts` | The correct versions — compiles clean |
| `kata.ts` | Broken TODO exercises the learner fixes |
| `kata.starter.ts` | Byte copy of `kata.ts`; `pnpm reset` restores it |
| `kata.solution.ts` | Fixed kata — compiles clean |
| `README.md` | Concept intro + exercise list; header states the split (e.g. "7 compile-error TODOs + 1 runtime logic bug") — validate the count against actual `tsc` output |
| `package.json`, `tsconfig.json` | pnpm; tsconfig per [tsconfig.md](tsconfig.md) base profile |

Conventions:

- **pnpm always**. Scripts: `check` (tsc), `explain` (pipes tsc output to `claude -p` as a tutor that nudges, never solves), `reset`, `solution`, `verify`.
- **Shared hero types** — the music-player domain (`Track`, `Playlist`, `Player`, `VolumeControl`, `Album`) reused across all katas and the quick reference, so learners fight the concept, not a new domain.
- **Current strict compiler** — katas compile under the latest TypeScript (see [../VERSIONS.md](../VERSIONS.md)) with the base strictness flags. After a major TS upgrade, re-run every kata's `check` (part of [../UPDATING.md](../UPDATING.md)).
- Exercises teach the *opinionated* way: solutions must follow [patterns.md](patterns.md) (e.g. an enum-themed kata's solution uses `as const`, and says why).

## Kata topic backlog

Work through patterns.md as a syllabus — one kata per section. Existing: null safety, scope/`this`. High-value next: discriminated unions + exhaustiveness, derive-don't-duplicate, `satisfies` vs `as`, narrowing (predicates/assertion functions), branded types, generics (when-not), template literals.

## Cheat sheets

- `typescript-quick-reference.md` in the learning repo — the drilling sheet, hero-typed examples. Keep it consistent with patterns.md; when a stance changes upstream, UPDATING.md step 3 flags it.
- [tsconfig.md](tsconfig.md) — the config cheat sheet; copy the matching profile into new projects rather than reciting flags from memory.
- Drill format: read a ❌ example, state the fix *before* looking at the ✅ — same muscle as the katas, zero setup.
