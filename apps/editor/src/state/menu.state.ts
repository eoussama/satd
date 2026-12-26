import type { IMenuState } from "../core/types/state/menu-state.type.ts";

import { isObject } from "@eoussama/core";
import { create } from "zustand";

import { MENU_RECENT_KEPT, MENU_STORAGE_KEY } from "../core/consts/menu.const.ts";
import { readStorage, writeStorage } from "../core/storage/storage.helper.ts";



/**
 * @description
 * Read what was used last from what the browser kept of it, which is not trusted
 *
 * @param value - What the browser kept
 * @returns The ids, none when it is no list of them
 */
function readUsed(value: unknown): ReadonlyArray<string> {
  const used: unknown = isObject(value) ? value.used : null;

  return Array.isArray(used) ? used.filter((id: unknown): id is string => typeof id === "string").slice(0, MENU_RECENT_KEPT) : [];
}

/**
 * @description
 * State management store for the command menu.
 * It starts with what the browser kept of what was used last, and with nothing known of the user's own textures.
 */
export const useMenuStore = create<IMenuState>((set, get) => ({

  /**
   * @description
   * The ids of what was used last, the latest first
   */
  used: readStorage(MENU_STORAGE_KEY, readUsed),

  /**
   * @description
   * What a sprite names each texture of the user's own game with, as far as its libraries were read by now
   */
  sprites: [],

  /**
   * @description
   * Take note that something was used, and keep it in the browser
   *
   * @param id - The id of the item
   */
  use(id: string): void {
    const used = [id, ...get().used.filter(other => other !== id)].slice(0, MENU_RECENT_KEPT);

    set({ used });
    writeStorage(MENU_STORAGE_KEY, { used });
  },

  /**
   * @description
   * Take the textures that are known of the user's own game by now
   *
   * @param sprites - What a sprite names each with
   */
  know(sprites: ReadonlyArray<string>): void {
    set({ sprites });
  },
}));
