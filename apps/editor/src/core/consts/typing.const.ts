/**
 * @description
 * The token at which the game always breaks a line of text, as the editor writes it
 */
export const LINE_BREAK = "~n~";

/**
 * @description
 * The id of what a screen reader is told of the keys of a text that is typed on the canvas, which is on the page from the start:
 * what the status bar says comes a moment after the field has the focus
 */
export const TYPING_HELP_ID = "typing-help";

/**
 * @description
 * How long the caret shows and is gone in turn while a text is typed on the canvas, in milliseconds
 */
export const CARET_BLINK = 530;

/**
 * @description
 * How far from the edge of what is seen of the stage the caret is brought as one types, in CSS pixels
 */
export const CARET_ROOM = 24;

/**
 * @description
 * The size of the letters of the field behind a text that is typed on the canvas, in CSS pixels. Under this one Safari on a tablet zooms the page as it takes the focus.
 */
export const TYPING_TEXT = 16;

/**
 * @description
 * How far around a text that is typed a press is still one in it, in CSS pixels
 */
export const TYPING_SLACK = 3;

/**
 * @description
 * How soon after a click or a tap another in the same place belongs to it, in milliseconds, where no browser counts them
 */
export const NEXT_CLICK_TIME = 500;

/**
 * @description
 * How large the field is while it lies under the pointer for the browser to open the menu of a field there, in CSS pixels
 */
export const MENU_FIELD_SIZE = 24;

/**
 * @description
 * How long it lies there at the most once the button came up, in milliseconds. Where the button opens the menu as it comes up, that follows at once.
 */
export const MENU_FIELD_TIME = 300;

/**
 * @description
 * How much lower than the window what is seen of it is at the least while the keyboard of a tablet covers the rest, in CSS pixels
 */
export const KEYBOARD_HEIGHT = 120;
