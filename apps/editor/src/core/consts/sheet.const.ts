/**
 * @description
 * What the step of the history that typing in the text of a document makes is called
 */
export const SHEET_STEP = "Edit as text";

/**
 * @description
 * How long a pause in the typing ends a step of the history, in milliseconds
 */
export const SHEET_PAUSE = 700;

/**
 * @description
 * How long the typing has to rest before TextDraws that a half-typed text lost are let go of, in milliseconds.
 * A brace that is deleted to be typed anew, or a comment that is opened, takes what is under it out of the text for as long as it takes to type the rest.
 */
export const SHEET_SETTLE = 1000;

/**
 * @description
 * How long the typing has to rest before a long text is read whole, in milliseconds, when only that tells what was typed
 */
export const SHEET_REST = 250;

/**
 * @description
 * How long a text can be to be read whole with every letter that is typed, in characters. Up to there it takes a few milliseconds.
 */
export const SHEET_LONG = 60_000;

/**
 * @description
 * How long the canvas may be kept waiting for what is written into the text at once, in milliseconds
 */
export const SHEET_SLICE = 8;

/**
 * @description
 * How often what a drag changes is written into the text while it goes on, in milliseconds, at the most
 */
export const SHEET_LIVE = 80;

/**
 * @description
 * How many times in a row what a drag changes may not be written in time before it is left for when the drag ends.
 * Once says nothing: the first of anything is slow.
 */
export const SHEET_MISSES = 3;

/**
 * @description
 * What the field shows under a text that has no TextDraw yet: what one looks like there
 */
export const SHEET_SAMPLE = "title {\n  text: \"San Andreas\";\n  position: 320 200;\n}";

/**
 * @description
 * How many TextDraws a text has for its letters to show before the canvas does. In a document of this many every change of it
 * takes the layers, the issues and the canvas most of a frame or more. A letter that waited for them would lag behind the keys.
 */
export const SHEET_MANY = 300;

/**
 * @description
 * How long the text of a file can be, in characters. It is twenty times what a server full of TextDraws takes.
 */
export const SHEET_MAX_LENGTH = 8_000_000;

/**
 * @description
 * What the text of a TextDraw has in it: a brace, and a property hardly any TextDraw goes without. Text without it is not read as one.
 */
export const SHEET_SIGN = /\{[^{}]*\b(?:text|position|letter-size|text-size|font)\s*:/;

/**
 * @description
 * What the name of a file of any text ends with. One that went through a chat has it, whatever the text is.
 */
export const PLAIN_EXTENSION = ".txt";
