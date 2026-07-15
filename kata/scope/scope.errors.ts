/* ============================================================================
   SCOPE & `this` — THE FAILURES (self-validating)

   Every block below is a real `this`-binding bug that TypeScript catches at
   COMPILE time under `strict` (which turns on `noImplicitThis`). Each broken
   line is preceded by `@ts-expect-error`, which asserts "the next line MUST
   error".

   → If a line still errors, the directive is silently consumed (file compiles).
   → If a line STOPS erroring, tsc reports the directive as *unused* and this
     file fails to compile.

   So this file is its own test: `tsc` passing == "TypeScript catches all of
   these". The corrected versions live in ./scope.ts.

   Mental model: a regular `function`/method binds `this` DYNAMICALLY (decided
   at the call site). An arrow binds `this` LEXICALLY (captured from the
   enclosing scope where it was defined). Most of these bugs are a regular
   function used where you needed the lexical one — or vice-versa.

   Domain = the music-player "hero" types reused across the quick reference.
   Run:  npx tsc --strict --lib es2022,dom --moduleDetection force scope.errors.ts
   ============================================================================ */

interface Track {
  readonly id: string;
  title: string;
  artist: string;
}

interface Album {
  title: string;
  sales: number;
}

// ============================================================================
// 1. REGULAR-FUNCTION CALLBACK INSIDE A METHOD — invents its own dynamic `this`
//    forEach calls the plain function with `this = undefined`, so the instance
//    is gone. `noImplicitThis` flags the read.
// ============================================================================
class Playlist {
  name = "Road Trip";
  tracks: Track[] = [];

  announce(): void {
    this.tracks.forEach(function (track) {
      // @ts-expect-error 2683 'this' implicitly has type 'any' — the plain function made a NEW this
      console.log(`${this.name}: ${track.title}`);
    });
  }
}

// ============================================================================
// 2. METHOD RETURNING A REGULAR FUNCTION — the returned function's `this` is
//    decided by whoever eventually calls it (usually undefined). Instance lost.
// ============================================================================
class VolumeControl {
  volume = 5;

  makeAdjuster(delta: number) {
    return function () {
      // @ts-expect-error 2683 'this' implicitly has type 'any' — a fresh dynamic this
      return this.volume + delta;
    };
  }
}

// ============================================================================
// 3. ARROWS CANNOT DECLARE A `this` PARAMETER — they have no own `this` to type
// ============================================================================
// @ts-expect-error 2730 An arrow function cannot have a 'this' parameter.
const recordSale = (this: Album, count: number): number => this.sales + count;

// ============================================================================
// 4. `this`-TYPED FUNCTION CALLED WITHOUT A RECEIVER — the context is `void`
// ============================================================================
function sellAlbum(this: Album, count: number): number {
  return this.sales + count;
}
// @ts-expect-error 2684 The 'this' context of type 'void' is not assignable to method's 'this' of type 'Album'.
sellAlbum(5_000);

// ============================================================================
// 5. `.call` WITH A WRONG-SHAPED RECEIVER — TypeScript checks the `this` arg
// ============================================================================
// @ts-expect-error 2345 receiver is missing 'sales' — not a valid Album `this`
sellAlbum.call({ title: "Blue" }, 1);

// ============================================================================
// 6. DETACHED `this`-TYPED METHOD, PLAIN CALL — severing the dot drops `this`
// ============================================================================
class Player {
  volume = 5;
  unmute(this: Player): void {
    this.volume = 5;
  }
}
const player = new Player();
const detached = player.unmute; // no receiver travels with a plain reference
// @ts-expect-error 2684 The 'this' context of type 'void' is not assignable to method's 'this' of type 'Player'.
detached();

// Reference the values so nothing is dead.
export { Playlist, VolumeControl, recordSale, sellAlbum, Player, player, detached };
