/* ============================================================================
   KATA — SOLUTION (compiles clean)

   The fixed version of ./kata.ts. Every bug is closed by choosing the `this`
   binding that matches the job — no `any`, no `!`, no `@ts-ignore`, no config
   weakening. The through-line: arrow = lexical (where defined), regular
   function/method = dynamic (how called).

   Verify:  npx tsc --strict --lib es2022,dom --moduleDetection force \
                --noEmit kata.solution.ts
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

// FIX 1: arrow callback → lexical `this` stays the Playlist.
export class Playlist {
  name = "Road Trip";
  tracks: Track[] = [
    { id: "t1", title: "Kind of Blue", artist: "Miles Davis" },
  ];

  announce(): void {
    this.tracks.forEach((track) => {
      console.log(`${this.name}: ${track.title}`);
    });
  }
}

// FIX 2: arrow timer callback keeps the countdown's `this`.
export class Countdown {
  remaining = 3;

  tick(): void {
    setTimeout(() => {
      console.log(`T-minus ${this.remaining}`);
    }, 1_000);
  }
}

// FIX 3: return an arrow — dynamic outside picks the instance, lexical inside
//        locks it in for good.
export class VolumeControl {
  volume = 5;

  makeAdjuster(delta: number) {
    return () => {
      return this.volume + delta;
    };
  }
}

// FIX 4: the `this` parameter belongs on a regular function, not an arrow.
export function recordSale(this: Album, count: number): number {
  this.sales += count;
  return this.sales;
}

// FIX 5: supply the receiver with `.call` so `this` is a real Album.
function applyRoyalty(this: Album, rate: number): number {
  return this.sales * rate;
}
const blue: Album = { title: "Kind of Blue", sales: 1_000 };
export const royalty = applyRoyalty.call(blue, 0.1);

// FIX 6: method shorthand gives dynamic `this` = the object itself.
export const featured = {
  title: "A Love Supreme",
  describe(): string {
    return `Now playing: ${this.title}`;
  },
};

// FIX 7: an arrow PROPERTY freezes `this` to the instance at construction, so
//        it survives being handed to addEventListener as a bare reference.
export class Player {
  volume = 5;

  mute = (): void => {
    this.volume = 0;
  };
}
export function wireMute(button: HTMLButtonElement, player: Player): void {
  button.addEventListener("click", player.mute);
}

// FIX 8: here you WANT dynamic `this` — a regular function lets the DOM hand
//        you the clicked element as `this`.
export function disableOnClick(button: HTMLButtonElement): void {
  button.addEventListener("click", function () {
    this.disabled = true;
  });
}
