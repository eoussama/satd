import type { TConfirmation } from "../enums/confirmation.enum.ts";
import type { TSnapTarget } from "../enums/snap-target.enum.ts";

import { EConfirmation } from "../enums/confirmation.enum.ts";
import { ESnapTarget } from "../enums/snap-target.enum.ts";



/*
 * What the settings that are on or off are called, apart from the options the menus of the editor offer: only the settings and the command menu ask for them.
 */

/**
 * @description
 * What a setting that is on or off is called, and what it does
 */
interface IFlagTitle {

  /**
   * @description
   * What the setting is called
   */
  readonly label: string;

  /**
   * @description
   * What the setting does, in a sentence
   */
  readonly hint: string;
}

/**
 * @description
 * What things can snap to, in the order the settings list them, each with what it is called and what it stands for
 */
export const SNAP_TARGET_TITLES: ReadonlyArray<readonly [target: TSnapTarget, title: IFlagTitle]> = [
  [ESnapTarget.GUIDES, { label: "Snap to the guides", hint: "The guides you drag out of the rulers, while they show, before anything else that is as near." }],
  [ESnapTarget.GRID, { label: "Snap to the grid", hint: "The lines of the grid, while it shows. What catches on nothing else goes to the nearest one." }],
  [ESnapTarget.SCREEN, { label: "Snap to the screen", hint: "The edges and the middle of the game's screen." }],
  [ESnapTarget.TEXTDRAWS, { label: "Snap to TextDraws", hint: "The sides and the middles of the other TextDraws in view, and gaps as wide as those between them." }],
];

/**
 * @description
 * What the editor can ask before doing, in the order the settings list them, each with what it is called and what it is about
 */
export const CONFIRMATION_TITLES: ReadonlyArray<readonly [confirmation: TConfirmation, title: IFlagTitle]> = [
  [EConfirmation.DELETE_PROJECT, { label: "Ask before deleting a project", hint: "A deleted project can be brought back for a moment either way." }],
  [EConfirmation.LEAVE_FILE, { label: "Ask before leaving unsaved changes", hint: "When a project has changes its file does not, and its tab or the window is closed." }],
  [EConfirmation.RESET_SETTINGS, { label: "Ask before resetting", hint: "When the settings, or all the shortcuts, are put back to their defaults." }],
];
