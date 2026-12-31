import type { TNullable } from "@eoussama/core";

import type { IImportState } from "../core/types/state/import-state.type.ts";

import { create } from "zustand";
import { toPlainScript } from "../core/character/code.helper.ts";
import { toUnfenced } from "../core/character/fence.helper.ts";



/**
 * @description
 * State management store for what is to be imported. It starts with no code.
 */
export const useImportStore = create<IImportState>((set, get) => ({

  /**
   * @description
   * The code
   */
  source: "",

  /**
   * @description
   * Where the caret is in it
   */
  caret: 0,

  /**
   * @description
   * What the file the code came from is called
   */
  file: null,

  /**
   * @description
   * Whether the names the code has for its colors are kept, as a palette
   */
  asPalette: true,

  /**
   * @description
   * Take code to import, as what is meant by it when a page or a chat changed it
   *
   * @param source - The code
   * @param file - What the file it came from is called, null unless given
   */
  take(source: string, file: TNullable<string> = null): void {
    set({ source: toPlainScript(toUnfenced(source)).replaceAll(/\r\n?/g, "\n"), caret: 0, file });
  },

  /**
   * @description
   * Change the code as the user edits it
   *
   * @param source - The code
   * @param caret - Where the caret is in it, 0 unless given
   */
  edit(source: string, caret: number = 0): void {
    set({ source, caret, file: source === "" ? null : get().file });
  },

  /**
   * @description
   * Keep the names the code has for its colors, or take their values alone
   *
   * @param asPalette - Whether the names are kept
   */
  setAsPalette(asPalette: boolean): void {
    set({ asPalette });
  },

  /**
   * @description
   * Let go of the code
   */
  clear(): void {
    set({ source: "", caret: 0, file: null, asPalette: true });
  },
}));
