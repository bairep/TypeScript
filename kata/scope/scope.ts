/* ============================================================================
   SCOPE & `this` — THE FIXES (compiles clean)

   Each section is the correct `this` handling for the matching failure in
   ./scope.errors.ts. This whole file typechecks clean under `strict` — that's
   the proof the fixes work.

   The one rule that resolves every case:
     • Regular function / method → DYNAMIC `this` (decided at the CALL site).
     • Arrow function            → LEXICAL `this` (captured where it is DEFINED).
   Pick the one whose question — "how am I called?" vs "where was I defined?" —
   matches your problem.

   Run:  npx tsc --strict --lib es2022,dom --moduleDetection force scope.ts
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
// 1. CALLBACK INSIDE A METHOD — use an ARROW to keep the instance's `this`
// ============================================================================
class Playlist {
  name = "Road Trip";
  tracks: Track[] = [];

  announce(): void {
    this.tracks.forEach((track) => {
      console.log(`${this.name}: ${track.title}`); // this = the Playlist
    });
  }
}

// ============================================================================
// 2. METHOD RETURNING A CALLBACK — return an ARROW so the instance rides along
//    Dynamic outside (which instance) + lexical inside (locked forever).
// ============================================================================
class VolumeControl {
  #volume = 5;

  makeAdjuster(delta: number) {
    // `control.makeAdjuster(...)` runs with this = control; the arrow freezes it
    return () => {
      this.#volume = Math.max(0, Math.min(10, this.#volume + delta));
      return this.#volume;
    };
  }
}

// ============================================================================
// 3. THE `this` PARAMETER BELONGS ON A REGULAR FUNCTION — arrows can't take one
// ============================================================================
function recordSale(this: Album, count: number): number {
  this.sales += count;
  return this.sales;
}

// ============================================================================
// 4. CALL A `this`-TYPED FUNCTION WITH `.call` / `.apply` — supply the receiver
// ============================================================================
function sellAlbum(this: Album, count: number): number {
  return this.sales + count;
}
const album: Album = { title: "Kind of Blue", sales: 1_000 };
const projected = sellAlbum.call(album, 5_000); // this = album, checked

// ============================================================================
// 5. METHOD PASSED BY REFERENCE — an ARROW PROPERTY survives detachment.
//    Its `this` is frozen to the instance when `new Player()` runs.
//    Keep normal methods as methods (prototype-shared; super/override work).
// ============================================================================
class Player {
  #volume = 5;

  mute = (): void => {
    this.#volume = 0; // this = the Player, wherever this arrow ends up
  };

  currentVolume(): number {
    return this.#volume; // ordinary method: called as player.currentVolume()
  }
}
const player = new Player();
const detachedMute = player.mute; // the instance travels inside the arrow
detachedMute();

// ============================================================================
// 6. OBJECT LITERAL — use METHOD SHORTHAND, never an arrow.
//    Object literals don't create scope, so an arrow's `this` would be the
//    module, not the object. Method shorthand gets dynamic `this` = the object.
// ============================================================================
const nowPlaying = {
  title: "A Love Supreme",
  describe(): string {
    return `Now playing: ${this.title}`; // this = nowPlaying
  },
};

// ============================================================================
// 7. WHEN YOU *WANT* DYNAMIC `this` — a REGULAR function receives call-site
//    context. The DOM calls the handler with this = the element clicked.
// ============================================================================
function disableOnClick(button: HTMLButtonElement): void {
  button.addEventListener("click", function () {
    this.disabled = true; // this: HTMLButtonElement — supplied by the DOM
  });
}

// ============================================================================
// 8. `.bind(this)` — the pre-arrow spelling. Freezes `this` for a plain method.
// ============================================================================
class Stopwatch {
  #elapsed = 0;

  start(): void {
    setInterval(this.tick.bind(this), 1_000); // bind locks this to the Stopwatch
  }

  tick(): void {
    this.#elapsed += 1;
  }
}

export {
  Playlist,
  VolumeControl,
  recordSale,
  sellAlbum,
  projected,
  Player,
  detachedMute,
  nowPlaying,
  disableOnClick,
  Stopwatch,
};
