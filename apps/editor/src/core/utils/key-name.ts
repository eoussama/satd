import type { TPlatform } from "@satd/keymap";

import { EPlatform } from "@satd/keymap";
import { getPlatform } from "./platform.ts";



/**
 * @description
 * Tell what the Alt key is called on the keyboard of the user, for a sentence that has it held: a Mac calls it Option
 *
 * @param platform - The kind of platform, the one the editor runs on unless given
 * @returns The name
 */
export function getAltName(platform: TPlatform = getPlatform()): string {
  return platform === EPlatform.APPLE ? "Option" : "Alt";
}
