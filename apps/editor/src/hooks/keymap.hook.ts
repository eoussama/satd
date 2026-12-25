import type { TKeymap } from "@satd/keymap";

import { getKeymap } from "../core/shortcuts/keymap.helper.ts";
import { useSettingsStore } from "../state/settings.state.ts";



/**
 * @description
 * Read the keymap in force, and keep it up to date: what uses it renders again when the user changes a shortcut,
 * and at no other change of the settings.
 *
 * @returns The keymap in force
 */
export function useKeymap(): TKeymap {
  return useSettingsStore(state => getKeymap(state.settings.shortcuts));
}
