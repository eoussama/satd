import type { TNullable } from "@eoussama/core";

import type { IPlayClick, IPlayZone } from "../play.type.ts";



/**
 * @description
 * The state of the preview, which has the game's screen as a player sees it: whether they select, what they can select,
 * what they point at, and what the script was told last. It is for the session, and nothing of it is kept.
 * What is pointed at changes as the pointer moves. It is drawn straight from here, and no component reads it.
 */
export interface IPlayState {

  /**
   * @description
   * Whether the player selects, as after a script has called SelectTextDraw. Otherwise nothing takes the hover color and nothing is clicked.
   */
  isSelecting: boolean;

  /**
   * @description
   * Whether the rectangles the cursor is tested against are shown over the screen
   */
  showsAreas: boolean;

  /**
   * @description
   * Everything a player can select on the screen, in the order it is read in
   */
  zones: ReadonlyArray<IPlayZone>;

  /**
   * @description
   * The ids of the TextDraws the cursor points at, each of which has the hover color. The last one is the one a click names.
   */
  pointed: ReadonlyArray<string>;

  /**
   * @description
   * The click the script was told of last, or null when there was none
   */
  click: TNullable<IPlayClick>;

  /**
   * @description
   * Whether the graphics card paints the screen when it is to be shown as in the game. It does not in a browser without WebGL2,
   * and while its context is lost: the screen is in outline then.
   */
  isPainting: boolean;

  /**
   * @description
   * Have the player select, or no longer
   *
   * @param isSelecting - Whether they do
   */
  setSelecting: (isSelecting: boolean) => void;

  /**
   * @description
   * Show the rectangles the cursor is tested against, or no longer
   *
   * @param shows - Whether they show
   */
  setAreas: (shows: boolean) => void;

  /**
   * @description
   * Take what a player can select on the screen as it is now. The same as before tells no listener.
   *
   * @param zones - Everything that can be selected, in the order it is read in
   */
  takeZones: (zones: ReadonlyArray<IPlayZone>) => void;

  /**
   * @description
   * Take what the cursor points at. The same as before tells no listener.
   *
   * @param ids - The ids of the TextDraws, from the lowest id of the game up
   */
  point: (ids: ReadonlyArray<string>) => void;

  /**
   * @description
   * Take a click, which the script is told of
   *
   * @param id - The id of the TextDraw it names
   * @param call - The callback the script is told with
   */
  tell: (id: string, call: string) => void;

  /**
   * @description
   * Forget what the script was told
   */
  forget: () => void;

  /**
   * @description
   * Take whether the graphics card paints
   *
   * @param isPainting - Whether it does
   */
  setPainting: (isPainting: boolean) => void;
}
