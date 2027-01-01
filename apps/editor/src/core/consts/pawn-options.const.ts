import type { TAccentStyle, TColorStyle, TFloatStyle, TLineEnding, TSetterPolicy, TVariableShape } from "@satd/pawn";

import type { TPaletteColors } from "../enums/palette-colors.enum.ts";
import type { IChoice } from "../types/choice.type.ts";

import { EAccentStyle, EColorStyle, EFloatStyle, ELineEnding, ESetterPolicy, EVariableShape } from "@satd/pawn";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";



/**
 * @description
 * Which setters can be written
 */
export const SETTER_CHOICES: ReadonlyArray<IChoice<TSetterPolicy>> = [
  { value: ESetterPolicy.CHANGED, label: "Needed", hint: "Leaves out what a new TextDraw has anyway, and what the game does not read of it." },
  { value: ESetterPolicy.ALL, label: "All", hint: "Writes all 15, also what the game does not read, so an import gets everything back." },
];

/**
 * @description
 * What the TextDraws can be kept in, in words that are true of a ring as well, whose steps have an array of their own whichever it is
 */
export const VARIABLE_CHOICES: ReadonlyArray<IChoice<TVariableShape>> = [
  { value: EVariableShape.NAMED, label: "Named", hint: "Variables named after the TextDraws here." },
  { value: EVariableShape.ARRAY, label: "Arrays", hint: "In arrays, the global TextDraws apart from the per-player ones." },
  { value: EVariableShape.SCRIPT, label: "As in the script", hint: "What the script has for each, declared as it is there. What was added since gets a free place of its arrays, or a name of its own." },
];

/**
 * @description
 * How floats can be written, each with what becomes of 0.48
 */
export const FLOAT_CHOICES: ReadonlyArray<IChoice<TFloatStyle>> = [
  { value: EFloatStyle.SHORTEST, label: "Shortest", hint: "0.48. Every number is read back as it is." },
  { value: EFloatStyle.CLASSIC, label: "Classic", hint: "0.479999. Six decimals, cut, as the in-game editors write them." },
  { value: EFloatStyle.FIXED, label: "Fixed", hint: "0.480. Rounded to as many decimals as you ask for." },
];

/**
 * @description
 * How colors can be written, each with what becomes of red
 */
export const COLOR_CHOICES: ReadonlyArray<IChoice<TColorStyle>> = [
  { value: EColorStyle.HEX, label: "Hex", hint: "0xFF0000FF, with red, green, blue and alpha to see." },
  { value: EColorStyle.DECIMAL, label: "Decimal", hint: "-16776961, as the in-game editors write it." },
];

/**
 * @description
 * How colors that follow a palette can be written, each with what becomes of gold
 */
export const PALETTE_COLOR_CHOICES: ReadonlyArray<IChoice<TPaletteColors>> = [
  { value: EPaletteColors.VALUES, label: "Values", hint: "0xF2C14EFF, written where it is used." },
  { value: EPaletteColors.NAMES, label: "Names", hint: "TD_COLOR_GOLD, from a #define line above the code." },
];

/**
 * @description
 * How accented letters can be written, each with what becomes of ñ
 */
export const ACCENT_CHOICES: ReadonlyArray<IChoice<TAccentStyle>> = [
  { value: EAccentStyle.ESCAPED, label: "Escapes", hint: "\\xAE; for ñ. Right in a file of any encoding." },
  { value: EAccentStyle.RAW, label: "Bytes", hint: "® for ñ. Right only in a file saved as Windows-1252, as the download is." },
];

/**
 * @description
 * What the lines inside a function can start with
 */
export const INDENT_CHOICES: ReadonlyArray<IChoice<string>> = [
  { value: "\t", label: "Tab", hint: "Each line inside a function starts with a tab." },
  { value: "  ", label: "2 spaces", hint: "Each line inside a function starts with two spaces." },
  { value: "    ", label: "4 spaces", hint: "Each line inside a function starts with four spaces." },
];

/**
 * @description
 * What the lines can end with
 */
export const LINE_ENDING_CHOICES: ReadonlyArray<IChoice<TLineEnding>> = [
  { value: ELineEnding.LF, label: "LF", hint: "Lines end with a line feed." },
  { value: ELineEnding.CRLF, label: "CRLF", hint: "Lines end the way Windows ends them." },
];
