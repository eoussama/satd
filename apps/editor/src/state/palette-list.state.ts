import type { TNullable } from "@eoussama/core";

import type { IPaletteListState, IPalettePage, IPaletteRenaming } from "../core/types/state/palette-list-state.type.ts";

import { create } from "zustand";
import { withMembers } from "../core/utils/set.ts";



/**
 * @description
 * State management store for the list of palettes in the properties. It is of the window and not kept: all of them are closed as the editor opens.
 */
export const usePaletteListStore = create<IPaletteListState>((set, get) => ({

  /**
   * @description
   * The ids of the palettes that are open in the list
   */
  opened: new Set<string>(),

  /**
   * @description
   * The palette that is given a name there, or null while none is
   */
  renaming: null,

  /**
   * @description
   * The color whose page is open, or null while none is
   */
  page: null,

  /**
   * @description
   * Open a palette in the list, or close it
   *
   * @param id - The id of the palette
   * @param isOpen - Whether it is open from now on
   */
  fold(id: string, isOpen: boolean): void {
    set({ opened: withMembers(get().opened, [id], isOpen) });
  },

  /**
   * @description
   * Give a palette a name in the list, or be done with that
   *
   * @param renaming - The palette, or null once it is done
   */
  rename(renaming: TNullable<IPaletteRenaming>): void {
    set({ renaming });
  },

  /**
   * @description
   * Open the page of a color, or close the one that is open. The palette it is in is opened with it.
   *
   * @param page - The color, or null to close it
   */
  show(page: TNullable<IPalettePage>): void {
    set({ page, ...page === null ? null : { opened: withMembers(get().opened, [page.palette], true) } });
  },
}));
