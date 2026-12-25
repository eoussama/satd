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

/**
 * @description
 * How large a handle is drawn, in CSS pixels
 */
export const HANDLE_SIZE = 7;

/**
 * @description
 * How far from its middle a handle is still grabbed, in CSS pixels, which is more than shows of it
 */
export const HANDLE_REACH = 7;

/**
 * @description
 * How far from its middle a handle is still grabbed by a finger, in CSS pixels
 */
export const HANDLE_TOUCH_REACH = 18;

/**
 * @description
 * The shortest a side is that has a handle drawn in its middle, in CSS pixels. On a shorter one it would lie on the handles of the corners.
 */
export const HANDLE_MIN_SIDE = 26;

/**
 * @description
 * The least room there is between the middles of two corner handles, in CSS pixels. Around something smaller they stand outside it,
 * where they would lie on one another and hide all of it.
 */
export const HANDLE_ROOM = 16;

/**
 * @description
 * How far into its rectangle a handle that is not drawn is still grabbed, in CSS pixels: as far as the line of the frame is thick,
 * so that what is inside is there to be moved by
 */
export const HANDLE_LINE_REACH = 2;

/**
 * @description
 * How far the pointer has to go with the button down for a press to become a drag, in CSS pixels
 */
export const DRAG_SLOP = 3;

/**
 * @description
 * How wide the band along each edge of the stage is in which a drag pans the canvas, in CSS pixels
 */
export const EDGE_BAND = 24;

/**
 * @description
 * How fast the canvas pans for each pixel the pointer of a drag is into that band or past the edge, in pixels a second
 */
export const EDGE_PULL = 10;

/**
 * @description
 * The fastest a drag pans the canvas, in CSS pixels a second, which is still slow enough to see what goes by
 */
export const EDGE_SPEED_MAX = 1600;

/**
 * @description
 * The longest a frame counts for as a drag pans the canvas, in milliseconds
 */
export const EDGE_STEP_MAX = 64;

/**
 * @description
 * How far apart two clicks may be and still be on the same place, in CSS pixels
 */
export const CLICK_SLOP = 4;

/**
 * @description
 * How long after a click another one in the same place still is a second one, which reaches the TextDraw below, in milliseconds.
 * It is the time it takes to see that what was picked is not what was meant.
 */
export const SECOND_CLICK_TIME = 3000;

/**
 * @description
 * How opaque the rectangle a marquee draws is filled
 */
export const MARQUEE_ALPHA = 0.14;

/**
 * @description
 * How opaque the frame around several selected TextDraws is, which is quieter than the frame of each
 */
export const GROUP_ALPHA = 0.5;

/**
 * @description
 * How large the words that tell the numbers of a drag are, in CSS pixels
 */
export const READOUT_TEXT = 11;
