# Updating this skill

Run this procedure when `scripts/check-drift.mjs` exits non-zero, when the user asks to update/verify TypeScript standards, or when you notice a claim here contradicted by a primary source.

## 1. Detect

```bash
node scripts/check-drift.mjs
```

- `DRIFT` — npm has a newer TypeScript than VERSIONS.md records.
- `STALE` — last verification is older than `max-age-days` (guidance may have rotted even if the version didn't move).

## 2. Re-verify against primary sources

Check each, newest first. Only primary sources — no blog-spam summaries.

1. **Compiler**: `https://registry.npmjs.org/typescript/latest` for the version; `https://devblogs.microsoft.com/typescript/` for release announcements. Note: new/changed/removed compiler flags, new defaults, new language features, breaking changes.
2. **Matt Pocock**: `https://www.totaltypescript.com/tsconfig-cheat-sheet` (diff against [references/tsconfig.md](references/tsconfig.md)) and `https://www.totaltypescript.com/articles` (scan titles since `last-verified` for changed stances or new patterns). Also check whether the *Total TypeScript* book has a newer edition and `https://www.aihero.dev/` for his agent-era TypeScript guidance.
3. **Ecosystem checks** (only if a release note points there): Node.js LTS type-stripping status, major schema-library changes (zod), `@types/node` majors.

## 3. Apply

- Update the three keys and the Snapshot + Changelog in [VERSIONS.md](VERSIONS.md). Set `last-verified` to today.
- Fold flag/default changes into [references/tsconfig.md](references/tsconfig.md) — keep the "defaults you can now omit" annotations accurate.
- Fold pattern/stance changes into [references/patterns.md](references/patterns.md). When Matt reverses a stance, record the old one under a "Superseded" note rather than silently rewriting, so training material stays explainable.
- If the kata convention or repo tooling is affected (e.g. a flag katas rely on is removed), update [references/training.md](references/training.md) and flag existing katas that need re-validation.

## 4. Validate

- `node scripts/check-drift.mjs` exits 0.
- Every version number claimed in this skill's files appears in VERSIONS.md (single source of truth — references should say "current", VERSIONS.md says what current *is*).
- Spot-check: one kata in the learning repo still type-checks under the new `tsc` (`pnpm check`).

## 5. Record

Summarize what changed and why in the VERSIONS.md Changelog, and save a lesson note via the `vault-brain` skill if a stance materially changed.
