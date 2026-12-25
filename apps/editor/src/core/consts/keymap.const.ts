import type { TKeymap } from "@satd/keymap";

import { createKeymap } from "@satd/keymap";
import { toCommandDefaults } from "../commands/keymap.helper.ts";
import { COMMANDS } from "./commands.const.ts";



/**
 * @description
 * The keymap in force: the shortcuts each command of the editor starts with
 */
export const KEYMAP: TKeymap = createKeymap(toCommandDefaults(COMMANDS));
