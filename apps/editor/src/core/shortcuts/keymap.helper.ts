import type { TNullable } from "@eoussama/core";
import type { TKeymap, TOverrides } from "@satd/keymap";

import { createKeymap } from "@satd/keymap";
import { COMMAND_DEFAULTS } from "../consts/keymap.const.ts";



/**
 * @description
 * The keymap that was built last, with the shortcuts it was built from.
 * The user's own shortcuts are never changed in place, so the same ones always make the same keymap.
 */
let built: TNullable<readonly [overrides: TOverrides, keymap: TKeymap]> = null;

/**
 * @description
 * Tell the keymap in force: the commands of the editor, each with the shortcuts the user left it with, or its defaults.
 * It is built once for the shortcuts it is given and handed back for as long as they are the same,
 * so a key press and a button that ask for it build nothing.
 *
 * @param overrides - The user's own shortcuts, as the settings have them
 * @returns The keymap in force
 */
export function getKeymap(overrides: TOverrides): TKeymap {
  if (built === null || built[0] !== overrides) {
    built = [overrides, createKeymap(COMMAND_DEFAULTS, overrides)];
  }

  return built[1];
}
