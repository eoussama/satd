/**
 * @description
 * How long everything has to rest before a screen reader is told what changed, in milliseconds.
 * A key that is held repeats faster than that, so what it did is told once, when it is let go of.
 */
export const ANNOUNCE_REST = 500;

/**
 * @description
 * How many of the last things a screen reader was told are kept on the page
 */
export const ANNOUNCEMENTS_KEPT = 3;
