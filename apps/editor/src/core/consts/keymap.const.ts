import type { ICommandDefault, TKeymap } from "@satd/keymap";

import { createKeymap } from "@satd/keymap";
import { toCommandDefaults } from "../commands/keymap.helper.ts";
import { COMMANDS } from "./commands.const.ts";



/**
 * @description
 * The shortcuts each command of the editor starts with, which the user's own shortcuts stand in place of
 */
export const COMMAND_DEFAULTS: ReadonlyArray<ICommandDefault> = toCommandDefaults(COMMANDS);

/**
 * @description
 * The keymap of someone who has changed no shortcut: every command with the shortcuts it starts with
 */
export const KEYMAP: TKeymap = createKeymap(COMMAND_DEFAULTS);
