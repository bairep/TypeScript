/* ============================================================================
   KATA — FIX THE `this` / SCOPE BUGS

   This file does NOT compile. It contains 8 real scope bugs on the music-player
   "hero" types. Your job: make `tsc` pass WITHOUT weakening the config and
   WITHOUT `any`, `!`, `@ts-ignore`, or `as` to bury the problem.

   The ONE question to ask on every TODO:
     • Do I want `this` decided by HOW I'm called?  → regular function / method
     • Do I want `this` frozen to WHERE I'm defined? → arrow function
   Most bugs below are the wrong answer to that question. One isn't a type error
   at all — it compiles and misbehaves at runtime (marked LOGIC BUG); fix it by
   reasoning, then confirm against ./kata.solution.ts.

   Run the checker:
     npx tsc --strict --lib es2022,dom --moduleDetection force --noEmit kata.ts

   Green = the 7 type errors are closed. Compare with ./kata.solution.ts only
   after you've tried. Expected: 7 compile-error TODOs (1–6, 8) + 1 logic bug
   that compiles but misbehaves at runtime (TODO 7).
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

// TODO 1: this callback loses the instance. Keep `this` = the Playlist.
export class Playlist {
  name = "Road Trip";
  tracks: Track[] = [
    { id: "t1", title: "Kind of Blue", artist: "Miles Davis" },
  ];

  announce(): void {
    this.tracks.forEach(function (track) {
      console.log(`${this.name}: ${track.title}`);
    });
  }
}

// TODO 2: the timer fires later with a fresh `this`. Keep the countdown's.
export class Countdown {
  remaining = 3;

  tick(): void {
    setTimeout(function () {
      console.log(`T-minus ${this.remaining}`);
    }, 1_000);
  }
}

// TODO 3: return a callback that stays tied to THIS VolumeControl instance.
export class VolumeControl {
  volume = 5;

  makeAdjuster(delta: number) {
    return function () {
      return this.volume + delta;
    };
  }
}

// TODO 4: only one kind of function can declare a `this` parameter.
//         This form won't compile — switch to the one that can.
export const recordSale = (this: Album, count: number): number => {
  this.sales += count;
  return this.sales;
};

// TODO 5: `applyRoyalty` needs an Album as its `this`. Supply one at the call.
function applyRoyalty(this: Album, rate: number): number {
  return this.sales * rate;
}
const blue: Album = { title: "Kind of Blue", sales: 1_000 };
export const royalty = applyRoyalty(0.1);

// TODO 6: `describe` should return THIS album's title, but an arrow in an
//         object literal never sees the object — object literals create no
//         scope, so its `this` is the module's (undefined here → won't
//         compile). Reach for method shorthand.
export const featured = {
  title: "A Love Supreme",
  describe: () => `Now playing: ${this.title}`,
};

// TODO 7: LOGIC BUG — `mute` is wired as a click handler. As a plain method its
//         `this` is the button at click time, not the Player, so it explodes at
//         runtime. Make it survive being detached from the dot.
export class Player {
  volume = 5;

  mute(): void {
    this.volume = 0;
  }
}
export function wireMute(button: HTMLButtonElement, player: Player): void {
  button.addEventListener("click", player.mute);
}

// TODO 8: This handler must disable the button that was clicked — it NEEDS
//         `this` = the element. An arrow captured the wrong scope. Which
//         function form lets the DOM hand you the element as `this`?
export function disableOnClick(button: HTMLButtonElement): void {
  button.addEventListener("click", () => {
    this.disabled = true;
  });
}
