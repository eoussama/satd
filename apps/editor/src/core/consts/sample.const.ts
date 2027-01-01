import type { TColorRole } from "../enums/color-role.enum.ts";

import { t } from "@satd/language";
import { EColorRole } from "../enums/color-role.enum.ts";



/**
 * @description
 * What a click with the color picker does for what is selected, by what the color is to it: for one TextDraw by its name, and for several by how many they are
 */
export const COLOR_HINTS: Readonly<Record<TColorRole, { readonly one: (name: string) => string; readonly several: (count: number) => string }>> = {
  [EColorRole.TEXT]: { one: name => t("sample.clickToTakeATextColorFor", { name }), several: count => t("sample.clickToTakeATextColorFor2", { count }) },
  [EColorRole.BOX]: { one: name => t("sample.clickToTakeABoxColorFor", { name }), several: count => t("sample.clickToTakeABoxColorFor2", { count }) },
  [EColorRole.TINT]: { one: name => t("sample.clickToTakeATintForName", { name }), several: count => t("sample.clickToTakeATintForCount", { count }) },
  [EColorRole.BACKGROUND]: { one: name => t("sample.clickToTakeABackgroundColorFor", { name }), several: count => t("sample.clickToTakeABackgroundColorFor2", { count }) },
  [EColorRole.ANY]: { one: name => t("common.clickToTakeAColorForName", { name }), several: count => t("sample.clickToTakeAColorForCount", { count }) },
};

/**
 * @description
 * What a click with the color picker does with nothing selected
 */
export const COPY_HINT = t("sample.clickToCopyAColor");

/**
 * @description
 * What a click does while a color is taken for what the screen of the project shows behind the TextDraws
 */
export const SCREEN_HINT = t("sample.clickToTakeABackgroundColorFor3");

/**
 * @description
 * What else there is to do with the color picker
 */
export const SAMPLE_KEYS_HINT = t("sample.theArrowKeysGoByAPixel");
