import type { IPlayZone } from "../core/types/play.type.ts";
import type { IPlayState } from "../core/types/state/play-state.type.ts";

import { create } from "zustand";
import { isSameSelection } from "../core/document/selection.helper.ts";



/**
 * @description
 * Check if what a player can select is the same as it was, and where it was
 *
 * @param first - What they can select
 * @param second - What they could
 * @returns True if nothing tells the two apart, false otherwise
 */
function isSameZones(first: ReadonlyArray<IPlayZone>, second: ReadonlyArray<IPlayZone>): boolean {
  return first.length === second.length && JSON.stringify(first) === JSON.stringify(second);
}

/**
 * @description
 * State management store for the preview, which has the game's screen as a player sees it.
 * It starts with the player selecting, nothing to select known yet, nothing pointed at and nothing told.
 */
export const usePlayStore = create<IPlayState>((set, get) => ({

  /**
   * @description
   * Whether the player selects
   */
  isSelecting: true,

  /**
   * @description
   * Whether the rectangles the cursor is tested against are shown
   */
  showsAreas: false,

  /**
   * @description
   * Everything a player can select on the screen
   */
  zones: [],

  /**
   * @description
   * The ids of the TextDraws the cursor points at
   */
  pointed: [],

  /**
   * @description
   * The click the script was told of last
   */
  click: null,

  /**
   * @description
   * Whether the graphics card paints, which it is taken to until the preview finds out otherwise
   */
  isPainting: true,

  /**
   * @description
   * Have the player select, or no longer
   *
   * @param isSelecting - Whether they do
   */
  setSelecting(isSelecting: boolean): void {
    if (isSelecting !== get().isSelecting) {
      set({ isSelecting, click: null });
    }
  },

  /**
   * @description
   * Show the rectangles the cursor is tested against, or no longer
   *
   * @param shows - Whether they show
   */
  setAreas(shows: boolean): void {
    if (shows !== get().showsAreas) {
      set({ showsAreas: shows });
    }
  },

  /**
   * @description
   * Take what a player can select on the screen as it is now
   *
   * @param zones - Everything that can be selected, in the order it is read in
   */
  takeZones(zones: ReadonlyArray<IPlayZone>): void {
    if (!isSameZones(zones, get().zones)) {
      set({ zones });
    }
  },

  /**
   * @description
   * Take what the cursor points at
   *
   * @param ids - The ids of the TextDraws
   */
  point(ids: ReadonlyArray<string>): void {
    if (!isSameSelection(ids, get().pointed)) {
      set({ pointed: ids });
    }
  },

  /**
   * @description
   * Take a click, which the script is told of
   *
   * @param id - The id of the TextDraw it names
   * @param call - The callback the script is told with
   */
  tell(id: string, call: string): void {
    set({ click: { id, call, count: (get().click?.count ?? 0) + 1 } });
  },

  /**
   * @description
   * Forget what the script was told
   */
  forget(): void {
    if (get().click !== null) {
      set({ click: null });
    }
  },

  /**
   * @description
   * Take whether the graphics card paints
   *
   * @param isPainting - Whether it does
   */
  setPainting(isPainting: boolean): void {
    if (isPainting !== get().isPainting) {
      set({ isPainting });
    }
  },
}));
