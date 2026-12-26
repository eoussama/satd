import type { TAlignTarget } from "../enums/align-target.enum.ts";
import type { TConfirmation } from "../enums/confirmation.enum.ts";
import type { TRulerUnit } from "../enums/ruler-unit.enum.ts";
import type { TSnapTarget } from "../enums/snap-target.enum.ts";
import type { TTheme } from "../enums/theme.enum.ts";
import type { TWheelAction } from "../enums/wheel-action.enum.ts";
import type { ISelectOption } from "../types/props/select-property.props.type.ts";

import { EAlignTarget } from "../enums/align-target.enum.ts";
import { EConfirmation } from "../enums/confirmation.enum.ts";
import { ERulerUnit } from "../enums/ruler-unit.enum.ts";
import { ESnapTarget } from "../enums/snap-target.enum.ts";
import { ETheme } from "../enums/theme.enum.ts";
import { EWheelAction } from "../enums/wheel-action.enum.ts";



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
 * The themes the editor can have, in the order they are offered
 */
export const THEME_OPTIONS: ReadonlyArray<ISelectOption<TTheme>> = [
  { value: ETheme.AUTO, label: "Auto" },
  { value: ETheme.DARK, label: "Dark" },
  { value: ETheme.LIGHT, label: "Light" },
];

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
  [EConfirmation.LEAVE_FILE, { label: "Ask before leaving unsaved changes", hint: "When a project has changes its file does not, and another is opened or the window is closed." }],
  [EConfirmation.RESET_SETTINGS, { label: "Ask before resetting", hint: "When the settings, or all the shortcuts, are put back to their defaults." }],
];

/**
 * @description
 * What several TextDraws can be aligned to, in the order it is offered
 */
export const ALIGN_TARGET_OPTIONS: ReadonlyArray<ISelectOption<TAlignTarget>> = [
  { value: EAlignTarget.SELECTION, label: "Selection" },
  { value: EAlignTarget.SCREEN, label: "Screen" },
];

/**
 * @description
 * The units the rulers can count in, in the order they are offered
 */
export const RULER_UNIT_OPTIONS: ReadonlyArray<ISelectOption<TRulerUnit>> = [
  { value: ERulerUnit.CANVAS, label: "Canvas units" },
  { value: ERulerUnit.PIXELS, label: "Screen pixels" },
];

/**
 * @description
 * What the wheel can do by itself, in the order it is offered
 */
export const WHEEL_ACTION_OPTIONS: ReadonlyArray<ISelectOption<TWheelAction>> = [
  { value: EWheelAction.PAN, label: "Pans" },
  { value: EWheelAction.ZOOM, label: "Zooms" },
];
