/**
 * @description
 * How far from where it was dragged something may land for the sake of a number that reads well, in pixels of the target screen.
 * It is far less than any screen shows.
 */
export const DRAG_TOLERANCE = 0.02;

/**
 * @description
 * The step a letter size is rounded to while the numbers a drag leaves are rounded: a hundredth, as scripts write it
 */
export const LETTER_SIZE_STEP = 0.01;

/**
 * @description
 * The last decimal a letter size is written with, which nothing on a screen shows
 */
export const LETTER_SIZE_HAIR = 0.0001;

/**
 * @description
 * How many of its last decimal are taken from a letter size at most for the lines of a text to break where they did
 */
export const LETTER_SIZE_HAIRS = 3;

/**
 * @description
 * The smallest a handle makes the letters of a text. Smaller ones are not letters anymore, and there would be nothing left to grab.
 */
export const LETTER_SIZE_MIN = 0.01;

/**
 * @description
 * The least room a handle leaves a text or a picture on an axis, in pixels of the target screen
 */
export const RESIZE_MIN = 1;
