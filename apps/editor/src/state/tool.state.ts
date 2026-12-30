import type { TNullable } from "@eoussama/core";
import type { THandle } from "@satd/snap";
import type { IPoint } from "@satd/viewport";

import type { TToolKind } from "../core/enums/tool-kind.enum.ts";
import type { IDocumentState } from "../core/types/state/document-state.type.ts";
import type { IToolState } from "../core/types/state/tool-state.type.ts";
import type { ICarried, IDragView, IPicked, TPickedKind } from "../core/types/tool.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the pointer on the canvas: what a press would do where it is, and the drag that goes on.
 * It starts with the pointer over nothing, no drag, and no tool taken up that draws.
 */
export const useToolStore = create<IToolState>((set, get) => ({

  /**
   * @description
   * What the next drag or click on the canvas draws or puts there, or null while a press selects, moves and resizes
   */
  tool: null,

  /**
   * @description
   * What was picked last for the tools that draw a sprite and a model preview and put a prefab
   */
  picked: { sprite: null, preview: null, prefab: null },

  /**
   * @description
   * The kind whose picker is open beside the toolbox, or null while none is
   */
  picker: null,

  /**
   * @description
   * What the pointer carries from the toolbox or out of a picker, or null while it carries nothing
   */
  carried: null,

  /**
   * @description
   * The cursor that says what a press would do where the pointer is
   */
  cursor: "",

  /**
   * @description
   * The handle the pointer is over, or null while it is over none
   */
  handle: null,

  /**
   * @description
   * What the drag that goes on shows, or null while there is none
   */
  drag: null,

  /**
   * @description
   * The document and what was selected in it as the drag that goes on found them, or null while there is none
   */
  held: null,

  /**
   * @description
   * The TextDraw or the group the last click reached under another one, or null when it reached none
   */
  reached: null,

  /**
   * @description
   * Whether a press takes the TextDraw itself, whatever group it is in
   */
  isDeep: false,

  /**
   * @description
   * Where the menu of the canvas was opened, or null while it is closed
   */
  menu: null,

  /**
   * @description
   * Whether nothing was selected as the menu of the canvas was opened last
   */
  menuOnNothing: true,

  /**
   * @description
   * Take up a tool that draws, or put it down. The picker of any other closes with that.
   *
   * @param tool - What it draws or puts on the canvas, or null to put down the one that is taken up
   */
  take(tool: TNullable<TToolKind>): void {
    const { picker, tool: before } = get();

    if (tool !== before) {
      set({ tool, picker: picker === tool ? picker : null });
    }
  },

  /**
   * @description
   * Take what was picked for a tool, which it draws from then on
   *
   * @param picked - What was picked
   */
  pick(picked: Partial<IPicked>): void {
    set({ picked: { ...get().picked, ...picked } });
  },

  /**
   * @description
   * Open the picker of a tool beside the toolbox, or close the one that is open
   *
   * @param kind - The kind it picks for, or null to close it
   */
  openPicker(kind: TNullable<TPickedKind>): void {
    if (kind !== get().picker) {
      set({ picker: kind });
    }
  },

  /**
   * @description
   * Take what the pointer carries, or that it carries nothing anymore
   *
   * @param carried - What it carries, or null
   */
  carry(carried: TNullable<ICarried>): void {
    set({ carried });
  },

  /**
   * @description
   * Take what a press would do where the pointer is now
   *
   * @param cursor - The cursor that says it
   * @param handle - The handle the pointer is over, or null
   */
  point(cursor: string, handle: TNullable<THandle>): void {
    if (cursor !== get().cursor || handle !== get().handle) {
      set({ cursor, handle });
    }
  },

  /**
   * @description
   * Take what a drag shows now, or that it is over
   *
   * @param drag - What it shows, or null once it is over
   */
  show(drag: TNullable<IDragView>): void {
    if (drag !== get().drag) {
      set({ drag });
    }
  },

  /**
   * @description
   * Have the panels stay with the document as a drag finds it, or let them go on once it is over
   *
   * @param held - The document and what is selected in it, or null once the drag is over
   */
  hold(held: TNullable<IDocumentState>): void {
    set({ held });
  },

  /**
   * @description
   * Take what the last click reached under another TextDraw
   *
   * @param reached - The TextDraw or the group it reached, or null when it reached none
   */
  reach(reached: TNullable<string>): void {
    if (reached !== get().reached) {
      set({ reached });
    }
  },

  /**
   * @description
   * Take whether a press takes the TextDraw itself, whatever group it is in
   *
   * @param isDeep - Whether Control or Command is held
   */
  setDeep(isDeep: boolean): void {
    if (isDeep !== get().isDeep) {
      set({ isDeep });
    }
  },

  /**
   * @description
   * Take where the menu of the canvas was opened, or that it is closed
   *
   * @param place - The place, or null once it is closed
   */
  openMenu(place: TNullable<IPoint>): void {
    set({ menu: place });
  },

  /**
   * @description
   * Take whether the menu of the canvas that opens is about the place, with nothing selected, or about what is
   *
   * @param menuOnNothing - Whether nothing is selected
   */
  setMenuOnNothing(menuOnNothing: boolean): void {
    set({ menuOnNothing });
  },
}));
