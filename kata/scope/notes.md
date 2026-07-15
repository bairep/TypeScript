**TODO 1 — `kata.ts:43` (TS2683)**

- **Wrong `this`:** you want *lexical* (the Playlist), but `forEach(function(){})` gives *dynamic* — decided at call-site, and `forEach` calls it bare.
- **Gotcha:** a regular function invents its own `this`; under strict it's untyped → implicit `any`.
- **Fix:** make the callback an **arrow** so it captures `announce`'s `this`.

**TODO 2 — `kata.ts:54` (TS2683)**

- **Wrong `this`:** same disease. `setTimeout` fires your function detached, later, with its own `this`.
- **Gotcha:** deferred regular-function callback = fresh `this`, not the Countdown.
- **Fix:** **arrow** callback inside `setTimeout`.

**TODO 3 — `kata.ts:65` (TS2683)**

- **Wrong `this`:** the *returned* `function(){}` binds `this` wherever the caller later invokes it — not this VolumeControl.
- **Gotcha:** a method returning a regular function leaks the binding to the call-site.
- **Fix:** **return an arrow** — it freezes `this` to the instance at creation.

**TODO 4 — `kata.ts:72–74` (TS2730 + two TS2532)**

- **Wrong form:** arrows *can't declare* a `this` parameter (72). Because the annotation is rejected, `this` collapses to `undefined`, so `.sales` reads as possibly-undefined (73, 74) — three errors, one cause.
- **Gotcha:** `this: T` is a fake first parameter only *regular functions* accept.
- **Fix:** switch to a **regular `function` with `this: Album`**. Fixing 72 clears 73 and 74.

**TODO 5 — `kata.ts:82` (TS2684)**

- **Wrong `this`:** `applyRoyalty(0.1)` is a bare call → `this` is `void`, not the `Album` the signature demands.
- **Gotcha:** a `this: T` typed function still needs *you* to supply the `this` at the call — the type doesn't do it.
- **Fix:** invoke with **`.call(blue, 0.1)`** (that's why `blue` exists on line 81).

**TODO 6 — `kata.ts:90` (TS2532)**

- **Wrong `this`:** the arrow captures the *module* scope, not the object literal. Object literals create no scope, so `this` is module-`this` (undefined).
- **Gotcha:** arrows never see the object they live in — lexical capture skips right past it.
- **Fix:** **method shorthand** `describe() { ... }` so `this` = the object at call time.

**TODO 8 — `kata.ts:112` (TS2683)**

- **Wrong `this`:** here you *want* dynamic — the DOM hands the clicked element as `this` — but the arrow froze `this` to the enclosing function.
- **Gotcha:** arrow = wrong choice when you need the caller's `this`. This is the mirror image of TODOs 1–3.
- **Fix:** a **regular `function`** callback (type it `this: HTMLButtonElement` if tsc still complains).
