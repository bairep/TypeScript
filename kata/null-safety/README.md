# Null Safety — validated examples + kata

Companion code for the **Null Safety** section of `../typescript-quick-reference.md`.
Every file is real TypeScript, checked under `strict` + `noUncheckedIndexedAccess` on TS 7.x.

## Files

| File | What it is | Should it compile? |
|---|---|---|
| `null-safety.errors.ts` | Every null/undefined bug, each under `@ts-expect-error` | ✅ clean — the directives *prove* TS catches each bug |
| `null-safety.ts` | The correct fix for each bug + the runtime null-check template | ✅ clean |
| `kata.ts` | 8 broken exercises to fix yourself (hero domain) | ❌ 7 compile errors + 1 logic bug — that's the point |
| `kata.starter.ts` | Pristine copy of the kata — **don't edit**; `pnpm reset` restores from it | ❌ (same as kata) |
| `kata.solution.ts` | The fixed kata | ✅ clean |

## Run it

```bash
pnpm install         # one-time: pulls TypeScript (see package.json)

pnpm check           # work the kata — fix kata.ts until this prints no errors
pnpm explain         # pipe the errors through Claude for a per-error tutor pass
pnpm reset           # restore kata.ts to the starting broken state
pnpm solution        # confirm kata.solution.ts compiles clean
pnpm verify          # confirm the 3 reference files compile clean (uses tsconfig.json)
```

| Script | Does |
|---|---|
| `check` | Compiles `kata.ts` under `strict` + `noUncheckedIndexedAccess`. Silence = solved. |
| `explain` | Feeds the `check` output to `claude -p` — a tutor explains each null/undefined error and the one fix to try next, without handing you the code. Needs the `claude` CLI on PATH. |
| `reset` | `cp kata.starter.ts kata.ts` — back to square one. |
| `solution` | Type-checks the reference solution. |
| `verify` | Type-checks `null-safety.ts`, `null-safety.errors.ts`, `kata.solution.ts`. |

> No pnpm? The raw command still works:
> `npx tsc --strict --noUncheckedIndexedAccess --lib es2022,dom --moduleDetection force --noEmit kata.ts`

## The self-validating trick

`null-safety.errors.ts` compiles **clean** even though it's full of bugs, because each bug
sits under `// @ts-expect-error`. If a future TypeScript version stops catching one of these,
that directive becomes *unused* and `tsc` fails — so the file is its own regression test.

## Kata rules

Fix every error **without** cheating: no `any`, no `!`, no `@ts-ignore`/`@ts-expect-error`,
no `as` to bury it, and don't weaken `tsconfig.json`. Narrow, guard, or default — the same
moves shown in `null-safety.ts`. Peek at `kata.solution.ts` only after you've tried.
