# tsconfig cheat sheet

Merged from Matt Pocock's TSConfig Cheat Sheet and the TypeScript 6/7 default changes. Version facts: see [../VERSIONS.md](../VERSIONS.md). Since TS 6, several of these are compiler defaults — **set them explicitly anyway**: configs get read by humans and copied between repos with different TS versions.

## Decision tree

1. **Does a bundler (Vite, esbuild, Bun, SWC) or the runtime (Bun, Node type-stripping) run your code?** → *bundler profile* (tsc only type-checks).
2. **Does `tsc` emit your JS?** → *tsc profile* (Node services, CLIs).
3. **Publishing a library?** → tsc profile + *library additions*.
4. **Monorepo?** → add *monorepo additions* per package.

## Base — every project

```jsonc
{
  "compilerOptions": {
    /* Strictness — the point of TypeScript */
    "strict": true,                    // default since TS 6; keep explicit
    "noUncheckedIndexedAccess": true,  // arr[i] is T | undefined until checked
    "noImplicitOverride": true,        // classes must say `override`
    "erasableSyntaxOnly": true,        // bans enum/namespace/param-properties → TS is types-only

    /* Modules */
    "moduleDetection": "force",        // every file is a module
    "isolatedModules": true,           // safe for single-file transpilers
    "verbatimModuleSyntax": true,      // forces `import type`; honest ESM/CJS syntax
    "resolveJsonModule": true,

    /* Environment */
    "target": "es2025",                // default since TS 6; lower only for old runtimes
    "types": [],                       // default since TS 6 — list globals explicitly (["node"], ...)

    /* DX */
    "skipLibCheck": true               // don't type-check node_modules .d.ts; big perf win
  }
}
```

## Profile A — bundler/runtime executes the code

```jsonc
{
  "compilerOptions": {
    "module": "preserve",   // mimics bundler module handling; implies bundler resolution
    "noEmit": true          // tsc is a type-checker only
  }
}
```

- DOM app: `"lib": ["es2025", "dom", "dom.iterable"]` (`dom.iterable` folded into `dom` since TS 6 — keep for older-version portability).
- JSX: `"jsx": "react-jsx"` (or what the framework preset dictates — extend the framework's base config when one exists).

## Profile B — tsc emits (Node service, CLI)

```jsonc
{
  "compilerOptions": {
    "module": "nodenext",   // correct ESM/CJS semantics for Node
    "outDir": "dist",
    "rootDir": "src",       // TS 7 defaults rootDir to the tsconfig dir — set when sources live in src/
    "sourceMap": true,
    "lib": ["es2025"],
    "types": ["node"]
  }
}
```

## Library additions (on top of Profile B)

```jsonc
{
  "compilerOptions": {
    "declaration": true,
    "declarationMap": true,        // consumers' go-to-definition lands in your .ts source
    "isolatedDeclarations": true   // forces annotated public API → fast parallel .d.ts emit; drop if too strict
  }
}
```

- Ship **ESM-only** unless a hard consumer constraint demands dual CJS/ESM; if dual, use a build tool (tsup/tsdown) rather than double tsc runs.
- Point `package.json` `"exports"` at `dist`, `"types"` per entry point. Never publish without `declarationMap` + sources, or consumers get opaque types.

## Monorepo additions (per internal package)

```jsonc
{
  "compilerOptions": {
    "composite": true,        // enables project references
    "declarationMap": true
  },
  "references": [{ "path": "../shared" }]
}
```

- Root `tsconfig.json` holds only `references`; shared flags live in a `tsconfig.base.json` each package extends.
- TS 7 builds referenced projects in parallel (`--builders N`); `tsc -b` is now fast enough to run in watch mode across the repo.

## Do not use (removed or superseded)

| Flag | Instead |
|---|---|
| `baseUrl` | project-root-relative `paths`, or `#/` subpath imports in package.json (TS 6+) |
| `moduleResolution: node`/`node10`/`classic` | `nodenext` (Node) or `bundler` (via `module: preserve`) |
| `target: es5`, `downlevelIteration` | removed — TS no longer downlevels that far |
| `module: amd/umd/systemjs/none`, `outFile` | removed — use a bundler |
| `esModuleInterop`/`allowSyntheticDefaultImports` set to `false` | interop is always on now |
| `experimentalDecorators` | standard (TC39) decorators, on by default |
| `paths` as an alias vanity layer (`@/utils`) | real package boundaries or `#/` subpath imports — aliases hide dependency direction |

## Migration to TS 7 (from ≤6)

1. Fix every deprecation TS 6 reports (`ignoreDeprecations` buys time only until 7).
2. Set `types` explicitly — the old "pull every `@types/*`" default is gone.
3. Set `rootDir` if sources are nested (new default is the tsconfig directory).
4. Template-type-checked frameworks (Vue/Svelte/Astro/Angular) may still pin TS 6 for the language plugin — keep `tsc6` side-by-side via `typescript@npm:@typescript/typescript6` if needed.
5. Perf tuning only if builds still hurt: `--checkers N` (default 4).
