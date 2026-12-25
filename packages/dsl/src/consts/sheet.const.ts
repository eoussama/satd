/**
 * @description
 * What the name of a file that holds a sheet ends with
 */
export const SHEET_EXTENSION = ".tds";

/**
 * @description
 * How deep groups can stand in one another, and parentheses too.
 * A group beyond it gives its rules nothing, and parentheses beyond it give no value.
 */
export const MAX_SHEET_DEPTH = 32;

/**
 * @description
 * What a declaration is indented by in a printed sheet, and in a sheet that shows no indentation of its own
 */
export const SHEET_INDENT = "  ";

/**
 * @description
 * How far a name can be from one a sheet knows and still be taken for it, in letters put in, left out or changed
 */
export const MAX_SUGGESTION_DISTANCE = 2;

/**
 * @description
 * What parts a name from the number that makes its id one no TextDraw above has, as in row#2
 */
export const ID_SEPARATOR = "#";
