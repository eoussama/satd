import type { TSheetProperty } from "../enums/index.ts";

import { t } from "@satd/language";
import { ESheetProperty } from "../enums/index.ts";



/**
 * @description
 * Names a property is known by elsewhere, each with the property it is here.
 * They are what is left of the name of a native once its prefix is gone, and what CSS calls the same thing.
 * A name is looked up in lower case with hyphens, as toPropertyName gives it.
 */
export const PROPERTY_ALIASES: Readonly<Record<string, TSheetProperty>> = {
  "align": ESheetProperty.ALIGNMENT,
  "text-align": ESheetProperty.ALIGNMENT,
  "content": ESheetProperty.TEXT,
  "string": ESheetProperty.TEXT,
  "pos": ESheetProperty.POSITION,
  "preview-rot": ESheetProperty.PREVIEW_ROTATION,
  "preview-veh-col": ESheetProperty.PREVIEW_VEHICLE_COLORS,
  "preview-colors": ESheetProperty.PREVIEW_VEHICLE_COLORS,
  "preview-vehicle-color": ESheetProperty.PREVIEW_VEHICLE_COLORS,
};

/**
 * @description
 * Properties of CSS that a sheet has nothing of the same name for, each with what to write in its place.
 * See "Messages that teach" in docs/dsl.md.
 */
export const PROPERTY_HINTS: Readonly<Record<string, string>> = {
  "width": t("dsl.aTextdrawHasNoWidth"),
  "height": t("dsl.aTextdrawHasNoHeight"),
  "left": t("dsl.whereATextdrawStandsIsItsPosition"),
  "top": t("dsl.whereATextdrawStandsIsItsPosition"),
  "x": t("dsl.whereATextdrawStandsIsItsPosition"),
  "y": t("dsl.whereATextdrawStandsIsItsPosition"),
  "font-size": t("dsl.theSizeOfTheLettersIsLetter"),
  "font-family": t("dsl.theFontIsFontANumberFrom"),
  "background": t("dsl.aBoxIsTurnedOnWithUse"),
  "box": t("dsl.aBoxIsTurnedOnWithUse2"),
  "text-shadow": t("dsl.aShadowIsShadowWhichIsIts"),
  "opacity": t("dsl.howOpaqueAColorIsIsIts"),
  "z-index": t("dsl.whatIsDrawnOverWhatIsThe"),
  "padding": t("dsl.theGameHasNoPadding"),
  "margin": t("dsl.theGameHasNoMargin"),
  "border": t("dsl.theGameHasNoBorderAnOutline"),
};

/**
 * @description
 * Functions of CSS, each with what a sheet writes in its place.
 * A sheet has no functions.
 */
export const FUNCTION_HINTS: Readonly<Record<string, string>> = {
  rgb: t("dsl.aColorIsWrittenRrggbbOrRrggbbaa"),
  rgba: t("dsl.aColorIsWrittenRrggbbaaWithIts"),
  hsl: t("dsl.aColorIsWrittenRrggbbOrRrggbbaa"),
  hsla: t("dsl.aColorIsWrittenRrggbbaaWithIts"),
  calc: t("dsl.arithmeticIsWrittenInParenthesesAloneAs"),
  var: t("dsl.aNamedValueIsWrittenName"),
};

/**
 * @description
 * At-words of CSS and of its preprocessors, without their at sign, each with what a sheet has in its place
 */
export const AT_WORD_HINTS: Readonly<Record<string, string>> = {
  "media": t("dsl.aSheetHasNoMediaQueriesThe"),
  "import": t("dsl.aSheetDoesNotReadOtherFiles"),
  "mixin": t("dsl.aSheetHasNoMixinsTheRules"),
  "include": t("dsl.aSheetHasNoMixinsTheRules"),
  "apply": t("dsl.aSheetHasNoMixinsTheRules"),
  "extend": t("dsl.aSheetHasNoMixinsTheRules"),
  "document": t("dsl.theDocumentIsNamedWithName"),
  "title": t("dsl.theDocumentIsNamedWithName"),
  "font-face": t("dsl.theGameHasSixFontsAndFont"),
};
