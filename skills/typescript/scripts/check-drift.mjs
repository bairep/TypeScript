#!/usr/bin/env node
// Zero-dependency drift check for the typescript skill.
// Exit 0 = current. Exit 1 = drift or stale (run UPDATING.md). Exit 2 = VERSIONS.md unparseable.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const versions = readFileSync(join(root, "VERSIONS.md"), "utf8");

const recorded = versions.match(/typescript-latest:\s*([\d.]+)/)?.[1];
const verified = versions.match(/last-verified:\s*(\d{4}-\d{2}-\d{2})/)?.[1];
const maxAge = Number(versions.match(/max-age-days:\s*(\d+)/)?.[1] ?? 90);

if (!recorded || !verified) {
  console.error("FAIL: VERSIONS.md is missing typescript-latest or last-verified keys");
  process.exit(2);
}

let failed = false;

const ageDays = Math.floor((Date.now() - new Date(verified).getTime()) / 86_400_000);
if (ageDays > maxAge) {
  console.error(`STALE: last verified ${verified} (${ageDays}d ago, max ${maxAge}d)`);
  failed = true;
} else {
  console.log(`OK: verified ${verified} (${ageDays}d ago, max ${maxAge}d)`);
}

try {
  const res = await fetch("https://registry.npmjs.org/typescript/latest", {
    signal: AbortSignal.timeout(10_000),
  });
  const { version } = await res.json();
  if (version !== recorded) {
    console.error(`DRIFT: npm typescript@latest is ${version}, VERSIONS.md records ${recorded}`);
    failed = true;
  } else {
    console.log(`OK: typescript ${version} matches npm latest`);
  }
} catch (err) {
  // Offline/sandboxed runs still get the staleness check; drift just isn't verified.
  console.error(`WARN: npm registry unreachable (${err.message}) — version drift not checked`);
}

process.exit(failed ? 1 : 0);
