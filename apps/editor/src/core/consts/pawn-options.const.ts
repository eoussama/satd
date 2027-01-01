import type { TAccentStyle, TColorStyle, TFloatStyle, TLineEnding, TSetterPolicy, TVariableShape } from "@satd/pawn";

import type { TPaletteColors } from "../enums/palette-colors.enum.ts";
import type { IChoice } from "../types/choice.type.ts";

import { t } from "@satd/language";
import { EAccentStyle, EColorStyle, EFloatStyle, ELineEnding, ESetterPolicy, EVariableShape } from "@satd/pawn";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";



/**
 * @description
 * Which setters can be written
 */
export const SETTER_CHOICES: ReadonlyArray<IChoice<TSetterPolicy>> = [
  { value: ESetterPolicy.CHANGED, label: t("pawnOptions.needed"), hint: t("pawnOptions.leavesOutWhatANewTextdrawHas") },
  { value: ESetterPolicy.ALL, label: t("pawnOptions.all"), hint: t("pawnOptions.writesAll15AlsoWhatTheGame") },
];

/**
 * @description
 * What the TextDraws can be kept in, in words that are true of a ring as well, whose steps have an array of their own whichever it is
 */
export const VARIABLE_CHOICES: ReadonlyArray<IChoice<TVariableShape>> = [
  { value: EVariableShape.NAMED, label: t("pawnOptions.named"), hint: t("pawnOptions.variablesNamedAfterTheTextdrawsHere") },
  { value: EVariableShape.ARRAY, label: t("pawnOptions.arrays"), hint: t("pawnOptions.inArraysTheGlobalTextdrawsApartFrom") },
  { value: EVariableShape.SCRIPT, label: t("pawnOptions.asInTheScript"), hint: t("pawnOptions.whatTheScriptHasForEachDeclared") },
];

/**
 * @description
 * How floats can be written, each with what becomes of 0.48
 */
export const FLOAT_CHOICES: ReadonlyArray<IChoice<TFloatStyle>> = [
  { value: EFloatStyle.SHORTEST, label: t("pawnOptions.shortest"), hint: t("pawnOptions.048EveryNumberIsReadBack") },
  { value: EFloatStyle.CLASSIC, label: t("pawnOptions.classic"), hint: t("pawnOptions.0479999SixDecimalsCutAsThe") },
  { value: EFloatStyle.FIXED, label: t("pawnOptions.fixed"), hint: t("pawnOptions.0480RoundedToAsManyDecimals") },
];

/**
 * @description
 * How colors can be written, each with what becomes of red
 */
export const COLOR_CHOICES: ReadonlyArray<IChoice<TColorStyle>> = [
  { value: EColorStyle.HEX, label: t("pawnOptions.hex"), hint: t("pawnOptions.0xff0000ffWithRedGreenBlueAndAlpha") },
  { value: EColorStyle.DECIMAL, label: t("pawnOptions.decimal"), hint: t("pawnOptions.16776961AsTheInGameEditorsWrite") },
];

/**
 * @description
 * How colors that follow a palette can be written, each with what becomes of gold
 */
export const PALETTE_COLOR_CHOICES: ReadonlyArray<IChoice<TPaletteColors>> = [
  { value: EPaletteColors.VALUES, label: t("pawnOptions.values"), hint: t("pawnOptions.0xf2c14effWrittenWhereItIsUsed") },
  { value: EPaletteColors.NAMES, label: t("pawnOptions.names"), hint: t("pawnOptions.tdColorGoldFromADefineLine") },
];

/**
 * @description
 * How accented letters can be written, each with what becomes of ñ
 */
export const ACCENT_CHOICES: ReadonlyArray<IChoice<TAccentStyle>> = [
  { value: EAccentStyle.ESCAPED, label: t("pawnOptions.escapes"), hint: t("pawnOptions.xaeForNRightInAFile") },
  { value: EAccentStyle.RAW, label: t("pawnOptions.bytes"), hint: t("pawnOptions.forNRightOnlyInAFile") },
];

/**
 * @description
 * What the lines inside a function can start with
 */
export const INDENT_CHOICES: ReadonlyArray<IChoice<string>> = [
  { value: "\t", label: t("pawnOptions.tab"), hint: t("pawnOptions.eachLineInsideAFunctionStartsWith") },
  { value: "  ", label: t("pawnOptions.twoSpaces"), hint: t("pawnOptions.eachLineInsideAFunctionStartsWith2") },
  { value: "    ", label: t("pawnOptions.fourSpaces"), hint: t("pawnOptions.eachLineInsideAFunctionStartsWith3") },
];

/**
 * @description
 * What the lines can end with
 */
export const LINE_ENDING_CHOICES: ReadonlyArray<IChoice<TLineEnding>> = [
  { value: ELineEnding.LF, label: "LF", hint: t("pawnOptions.linesEndWithALineFeed") },
  { value: ELineEnding.CRLF, label: "CRLF", hint: t("pawnOptions.linesEndTheWayWindowsEndsThem") },
];
