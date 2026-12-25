import type { TNullable } from "@eoussama/core";

import type { TOutlineReason } from "../enums/outline-reason.enum.ts";
import type { TViewMode } from "../enums/view-mode.enum.ts";
import type { IViewOptions } from "../types/view.type.ts";

import { useGameStore } from "../../state/game.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { EOutlineReason } from "../enums/outline-reason.enum.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";



/**
 * @description
 * Tell why the stage shows the document in outline, if it does. The game view needs two things the editor does not ship:
 * files of the user's game to take the fonts and the textures from, and a browser that paints with WebGL2.
 * Without either there is only the outline view, whatever the user chose.
 *
 * @param options - The view options, which say whether the user chose the outline view
 * @param hasGame - Whether files of the user's game are known
 * @param hasWebgl - Whether the browser gave the stage WebGL2
 * @returns Why the document is in outline, or null when it is shown as the game draws it
 */
export function getOutlineReason(options: IViewOptions, hasGame: boolean, hasWebgl: boolean): TNullable<TOutlineReason> {
  if (!hasGame) {
    return EOutlineReason.NO_GAME;
  }

  if (!hasWebgl) {
    return EOutlineReason.NO_WEBGL;
  }

  return options[EViewOption.OUTLINE] ? EOutlineReason.CHOSEN : null;
}

/**
 * @description
 * Tell which way the stage shows the document: as the game draws it when it can and the user did not choose otherwise,
 * and in outline in every other case
 *
 * @param options - The view options, which say whether the user chose the outline view
 * @param hasGame - Whether files of the user's game are known
 * @param hasWebgl - Whether the browser gave the stage WebGL2
 * @returns The view the stage shows
 */
export function getViewMode(options: IViewOptions, hasGame: boolean, hasWebgl: boolean): TViewMode {
  return getOutlineReason(options, hasGame, hasWebgl) === null ? EViewMode.GAME : EViewMode.OUTLINE;
}

/**
 * @description
 * Read why the stage shows the document in outline now, from the stores. The game view can be the one to show
 * and paint nothing for now, which is a reason of its own.
 *
 * @returns Why the document is in outline, or null when it is shown as the game draws it
 */
export function readOutlineReason(): TNullable<TOutlineReason> {
  const { options, webgl, painting } = useViewStore.getState();

  return getOutlineReason(options, useGameStore.getState().game !== null, webgl) ?? (painting ? null : EOutlineReason.NOT_PAINTED);
}

/**
 * @description
 * Read which way the stage shows the document now, from the stores
 *
 * @returns The view the stage shows
 */
export function readViewMode(): TViewMode {
  return readOutlineReason() === null ? EViewMode.GAME : EViewMode.OUTLINE;
}
