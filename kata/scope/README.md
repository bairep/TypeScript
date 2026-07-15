# Scope & `this` — validated examples + kata

Companion code for the **Scope & `this` — Arrow vs Regular Functions** section
of `../typescript-quick-reference.md`. Every file is real TypeScript, checked
under `strict` (which enables `noImplicitThis`) on TS 7.x.

**The one rule that decides every case:**

- Regular `function` / method → **dynamic** `this` — decided at the **call site**.
- Arrow function → **lexical** `this` — captured from where it was **defined**.

Ask *"do I want `this` from HOW I'm called, or from WHERE I'm defined?"* and the
choice falls out.

## Files

| File | What it is | Should it compile? |
|---|---|---|
| `scope.errors.ts` | Every `this`/scope bug, each under `@ts-expect-error` | ✅ clean — the directives *prove* TS catches each bug |
| `scope.ts` | The correct arrow-vs-method choice for each case | ✅ clean |
| `kata.ts` | 8 broken exercises to fix yourself (music-player domain) | ❌ 7 compile errors + 1 logic bug — that's the point |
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
| `check` | Compiles `kata.ts` under `strict`. Silence = the 7 type errors are closed. |
| `explain` | Feeds the `check` output to `claude -p` — a tutor explains each `this`-binding error (dynamic vs lexical) and the one fix to try next, without handing you the code. Needs the `claude` CLI on PATH. |
| `reset` | `cp kata.starter.ts kata.ts` — back to square one. |
| `solution` | Type-checks the reference solution. |
| `verify` | Type-checks `scope.ts`, `scope.errors.ts`, `kata.solution.ts`. |

> No pnpm? The raw command still works:
> `npx tsc --strict --lib es2022,dom --moduleDetection force --noEmit kata.ts`

## The self-validating trick

`scope.errors.ts` compiles **clean** even though it's full of bugs, because each
bug sits under `// @ts-expect-error`. If a future TypeScript version stops
catching one of these, that directive becomes *unused* and `tsc` fails — so the
file is its own regression test.

## What each TODO trains

| TODO | Scenario | Right call |
|---|---|---|
| 1 | Callback inside a method (`forEach`) | **arrow** — keep the instance's `this` |
| 2 | Timer callback inside a method (`setTimeout`) | **arrow** — same |
| 3 | Method that *returns* a callback | **return an arrow** — dynamic picks the instance, lexical locks it |
| 4 | A `this` parameter on a function | **regular function** — arrows can't declare `this` |
| 5 | Calling a `this`-typed function | **`.call(receiver, …)`** — supply the `this` |
| 6 | Method on an object literal | **method shorthand** — an arrow there means the module, not the object |
| 7 | Method wired as an event handler *(logic bug — compiles, crashes at runtime)* | **arrow property** — survives detachment |
| 8 | Handler that needs the clicked element | **regular function** — you *want* the DOM's call-site `this` |

Note the pivot: TODOs 1–3 fix a bug by switching **to** an arrow; TODO 8 fixes
one by switching **away** from an arrow. Same tools, opposite answer — because
the *question* changed.

## Kata rules

Fix every error **without** cheating: no `any`, no `!`, no `@ts-ignore` /
`@ts-expect-error`, no `as` to bury it, and don't weaken `tsconfig.json`. Choose
the binding that fits — arrow for lexical, regular function/method for dynamic —
the same moves shown in `scope.ts`. Peek at `kata.solution.ts` only after you've
tried.
