// Bombchus set off by hand (#57). While a running Bombchu is targeted, the attack button sets it off, and the press is
// taken by the mod so Link doesn't swing into the blast.
import actors from "longshot/actors";
import { action } from "longshot/input";
import log from "longshot/log";
import player from "longshot/player";
import { frame, state } from "longshot/game";
import type { Action } from "longshot";

/** The Bombchu running on the floor, by actor type. From the game's files, not seen in a run. Pickups (`Obj_Bombchu`) must not match. */
const BOMBCHU = /^Item_Bombchu$/;

/** The keybind setting in mod.toml. Its pad is the game's B (the sword's button); it is taken only while a Bombchu is targeted. */
const SETTING = "detonate";

let press: Action | null = null;
/** Set when the keybind can't be made (no `detonate` setting in mod.toml): said once, then left alone. */
let broken = false;

function targetedBombchu() {
  const target = player.target();
  return target && BOMBCHU.test(target.type) ? target : null;
}

export function start(): void {
  frame.on(() => {
    // Cheap check first: a read of the target, and the action only exists while a Bombchu is in it.
    const wanted = !broken && state().mode === "play" && targetedBombchu() !== null;
    if (wanted && !press) {
      try {
        press = action(SETTING, { consume: true });
      } catch (e) {
        broken = true;
        log.warn(`bombchu: no "${SETTING}" keybind (${(e as Error).message}), so Bombchus stay as they are`);
        return;
      }
      press.pressed.on(() => {
        const bombchu = targetedBombchu();
        if (!bombchu) return;
        // actors.light lights only a bomb's fuse. Whether a Bombchu takes it is not in the docs: if it doesn't, nothing happens.
        if (actors.light(bombchu.actor)) return;
        // Nothing to gain by taking the button, so it goes back to the game.
        broken = true;
        log.warn("bombchu: this one can't be set off by light, so the button is left alone");
      });
    } else if (!wanted && press && !press.held()) {
      // (not while the button is still down: the game would see the rest of the press and swing the sword)
      press.release();
      press = null;
    }
  });
}
