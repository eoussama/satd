import type { TNullable } from "@eoussama/core";
import type { IPalette } from "@satd/model";

import type { IPaletteChange } from "../core/types/palette.type.ts";
import type { IPaletteState } from "../core/types/state/palette-state.type.ts";

import { isSamePalette, withPalette } from "@satd/model";
import { create } from "zustand";
import { readKeptPalettes, writeKeptPalettes } from "../core/palette/storage.helper.ts";



/**
 * @description
 * Put the palettes of a list behind those of another one that has none of their ids
 *
 * @param first - The list that goes before the other
 * @param second - The other
 * @returns Both as one
 */
function join(first: ReadonlyArray<IPalette>, second: ReadonlyArray<IPalette>): ReadonlyArray<IPalette> {
  return [...first, ...second.filter(({ id }) => first.every(palette => palette.id !== id))];
}

/**
 * @description
 * Find what is other in a list of palettes than it was
 *
 * @param before - The list as it was
 * @param after - The list as it is
 * @returns What became of each palette that is not the same, those that are gone first
 */
function findChanges(before: ReadonlyArray<IPalette>, after: ReadonlyArray<IPalette>): ReadonlyArray<IPaletteChange> {
  const gone = before.flatMap((palette, index) => after.some(({ id }) => id === palette.id) ? [] : [{ before: palette, after: null, index }]);
  const others = after.flatMap((palette, index) => {
    const known = before.find(({ id }) => id === palette.id) ?? null;

    return isSamePalette(known, palette) ? [] : [{ before: known, after: palette, index }];
  });

  return [...gone, ...others];
}

/**
 * @description
 * State management store for the palettes of this browser. It starts from what the browser kept.
 */
export const usePaletteStore = create<IPaletteState>((set, get) => {
  /**
   * @description
   * Read the palettes a change is made on: those the browser has now, or those of this window where it does not keep them,
   * and where it was cleared, which is no way to take one out
   *
   * @returns The palettes
   */
  const readBase = (): ReadonlyArray<IPalette> => {
    const { isKept, palettes } = get();
    const kept = readKeptPalettes();

    return kept === null || !isKept ? join(palettes, kept ?? []) : kept;
  };

  return {

    /**
     * @description
     * The palettes, in the order they were made
     */
    palettes: readKeptPalettes() ?? [],

    /**
     * @description
     * Whether the browser keeps the palettes, which it is taken to until it does not
     */
    isKept: true,

    /**
     * @description
     * The palettes that are being typed in the text and that the browser is yet to hear of, as it had them before
     */
    typed: new Map<string, IPalette>(),

    /**
     * @description
     * Have the browser keep a palette, in place of the one it has under that id
     *
     * @param id - The id of the palette
     * @param palette - The palette, or null to have it go
     * @param index - How many are to stand before one that was not there, all of them unless given
     */
    put(id: string, palette: TNullable<IPalette>, index?: number): void {
      const base = readBase();
      const isThere = base.some(other => other.id === id);
      const palettes = palette === null
        ? base.filter(other => other.id !== id)
        : isThere || index === undefined ? withPalette(base, palette) : base.toSpliced(index, 0, palette);

      set({ palettes, isKept: writeKeptPalettes(palettes) });
    },

    /**
     * @description
     * Show a palette as it is while something of it is dragged, with nothing of it kept
     *
     * @param palette - The palette
     */
    show(palette: IPalette): void {
      set({ palettes: withPalette(get().palettes, palette) });
    },

    /**
     * @description
     * Take which palettes are being typed and are yet to come to the browser
     *
     * @param typed - Each as the browser had it as that began, by its id
     */
    wait(typed: ReadonlyMap<string, IPalette>): void {
      if (typed.size > 0 || get().typed.size > 0) {
        set({ typed });
      }
    },

    /**
     * @description
     * Take the palettes as another window of the editor has just kept them
     *
     * @returns What is other than this window had it
     */
    follow(): ReadonlyArray<IPaletteChange> {
      const { palettes: before } = get();
      const changes = findChanges(before, readBase());

      if (changes.length > 0) {
        set({ palettes: readBase() });
      }

      return changes;
    },

    /**
     * @description
     * Have the browser keep the palettes this window has again, beside what it has of others
     */
    keep(): void {
      const palettes = join(readKeptPalettes() ?? [], get().palettes);

      set({ palettes, isKept: writeKeptPalettes(palettes) });
    },
  };
});
