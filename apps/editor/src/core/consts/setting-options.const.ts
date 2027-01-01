import type { TAlignTarget } from "../enums/align-target.enum.ts";
import type { TRulerUnit } from "../enums/ruler-unit.enum.ts";
import type { TTheme } from "../enums/theme.enum.ts";
import type { TWheelAction } from "../enums/wheel-action.enum.ts";
import type { ISelectOption } from "../types/props/select-property.props.type.ts";

import { EAlignTarget } from "../enums/align-target.enum.ts";
import { ERulerUnit } from "../enums/ruler-unit.enum.ts";
import { ETheme } from "../enums/theme.enum.ts";
import { EWheelAction } from "../enums/wheel-action.enum.ts";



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
