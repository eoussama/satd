import type { TCodeTone } from "../enums/code-tone.enum.ts";

import { ECodeTone } from "../enums/code-tone.enum.ts";



/**
 * @description
 * How tall a line of code is where code is shown, in CSS pixels
 */
export const CODE_LINE_HEIGHT = 18;

/**
 * @description
 * How far there is from the top of where code is shown to its first line, in CSS pixels, and from its last line to the bottom
 */
export const CODE_PADDING = 8;

/**
 * @description
 * How tall a line of a note beside code is, in CSS pixels
 */
export const NOTE_LINE_HEIGHT = 16;

/**
 * @description
 * How much of a row of notes is not lines: what is left over them and under them, and the line between two rows, in CSS pixels
 */
export const NOTE_ROW_PADDING = 13;

/**
 * @description
 * The class that gives each kind of piece of code its color
 */
export const CODE_COLORS: Readonly<Record<TCodeTone, string>> = {
  [ECodeTone.COMMENT]: "text-code-comment",
  [ECodeTone.KEYWORD]: "text-code-keyword",
  [ECodeTone.FUNCTION]: "text-code-function",
  [ECodeTone.CONSTANT]: "text-code-constant",
  [ECodeTone.TAG]: "text-code-tag",
  [ECodeTone.NUMBER]: "text-code-number",
  [ECodeTone.STRING]: "text-code-string",
};
