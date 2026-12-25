/**
 * @description
 * How far the box of a text reaches past the text on every side, in real pixels.
 * It is not scaled with the screen, so it is smaller next to the text on a larger screen.
 */
export const BOX_PADDING = 4;

/**
 * @description
 * How many numbers of lines the game can tell apart when it sizes a box: it keeps the number in one byte.
 * A text of more lines than that gets the box of what is left over.
 */
export const BOX_LINE_COUNTS = 256;
