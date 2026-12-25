/**
 * @description
 * The least distance between two lines of the grid for them to be drawn, in CSS pixels.
 * Closer than that the lines are noise, and only the major ones are left.
 */
export const GRID_MINOR_SPACING = 8;

/**
 * @description
 * The least distance between two major lines of the grid, in CSS pixels.
 * A major line is every fifth or tenth line, then every fiftieth or hundredth, as far apart as it takes.
 */
export const GRID_MAJOR_SPACING = 40;

/**
 * @description
 * How opaque the lines of the grid are, over the game's screen
 */
export const GRID_MINOR_ALPHA = 0.07;

/**
 * @description
 * How opaque the major lines of the grid are, over the game's screen
 */
export const GRID_MAJOR_ALPHA = 0.16;

/**
 * @description
 * The least distance between two numbered ticks of a ruler, in CSS pixels, which leaves room for the number
 */
export const RULER_LABEL_SPACING = 64;

/**
 * @description
 * How long the ticks between two numbered ticks of a ruler are, in CSS pixels
 */
export const RULER_TICK_LENGTH = 4;

/**
 * @description
 * How opaque the ticks of a ruler are, which are quieter than its numbers
 */
export const RULER_TICK_ALPHA = 0.5;

/**
 * @description
 * How large the numbers of the rulers and the names of the TextDraws are, in CSS pixels
 */
export const STAGE_SMALL_TEXT = 10;

/**
 * @description
 * How large the label of the game's screen is, in CSS pixels
 */
export const STAGE_LABEL_TEXT = 11;

/**
 * @description
 * How far a label stands from what it names, in CSS pixels
 */
export const STAGE_LABEL_GAP = 6;

/**
 * @description
 * The smallest a line of a TextDraw's text is drawn at in the outline view, in CSS pixels. Below it letters are specks.
 */
export const OUTLINE_MIN_TEXT = 4;

/**
 * @description
 * How much of the height of its row a line of a TextDraw's text takes in the outline view
 */
export const OUTLINE_TEXT_FILL = 0.72;

/**
 * @description
 * The narrowest a TextDraw is named at in the outline view, in CSS pixels. A name is shortened to the width of its rectangle,
 * and in less room than this what is left of it is a letter or two that say nothing.
 */
export const OUTLINE_MIN_NAME_ROOM = 24;

/**
 * @description
 * How opaque the shade under the lines of the outline view is, where what lies behind them may be light
 */
export const STAGE_SHADE_ALPHA = 0.4;

/**
 * @description
 * How thick the dark edge around the letters of the outline view is where what lies behind them may be light, in CSS pixels.
 * Half of it lies under the letters.
 */
export const STAGE_SHADE_WIDTH = 3;

/**
 * @description
 * How far outside its rectangle a TextDraw is still pointed at, in CSS pixels, so that a thin one can be
 */
export const HOVER_SLACK = 3;
