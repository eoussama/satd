import type { TLanguage } from "@satd/language";
import type { TAlignTarget } from "../enums/align-target.enum.ts";
import type { TRulerUnit } from "../enums/ruler-unit.enum.ts";
import type { TTheme } from "../enums/theme.enum.ts";
import type { TWheelAction } from "../enums/wheel-action.enum.ts";
import type { ISelectOption } from "../types/props/select-property.props.type.ts";

import { LANGUAGES, t } from "@satd/language";
import { EAlignTarget } from "../enums/align-target.enum.ts";
import { ERulerUnit } from "../enums/ruler-unit.enum.ts";
import { ETheme } from "../enums/theme.enum.ts";
import { EWheelAction } from "../enums/wheel-action.enum.ts";



/**
 * @description
 * The themes the editor can have, in the order they are offered
 */
export const THEME_OPTIONS: ReadonlyArray<ISelectOption<TTheme>> = [
  { value: ETheme.AUTO, label: t("settingOptions.auto") },
  { value: ETheme.DARK, label: t("settingOptions.dark") },
  { value: ETheme.LIGHT, label: t("settingOptions.light") },
];

/**
 * @description
 * What several TextDraws can be aligned to, in the order it is offered
 */
export const ALIGN_TARGET_OPTIONS: ReadonlyArray<ISelectOption<TAlignTarget>> = [
  { value: EAlignTarget.SELECTION, label: t("settingOptions.selection") },
  { value: EAlignTarget.SCREEN, label: t("settingOptions.screen") },
];

/**
 * @description
 * The units the rulers can count in, in the order they are offered
 */
export const RULER_UNIT_OPTIONS: ReadonlyArray<ISelectOption<TRulerUnit>> = [
  { value: ERulerUnit.CANVAS, label: t("settingOptions.canvasUnits") },
  { value: ERulerUnit.PIXELS, label: t("settingOptions.screenPixels") },
];

/**
 * @description
 * What the wheel can do by itself, in the order it is offered
 */
export const WHEEL_ACTION_OPTIONS: ReadonlyArray<ISelectOption<TWheelAction>> = [
  { value: EWheelAction.PAN, label: t("settingOptions.pans") },
  { value: EWheelAction.ZOOM, label: t("settingOptions.zooms") },
];

/**
 * @description
 * The languages the editor speaks, each called what the people who speak it call it
 */
export const LANGUAGE_OPTIONS: ReadonlyArray<ISelectOption<TLanguage>> = LANGUAGES.map(({ id, name }) => ({ value: id, label: name }));
