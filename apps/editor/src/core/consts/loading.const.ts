/**
 * @description
 * How long the editor waits at most for a moment in which it has nothing else to do, before it goes on with what it does ahead, in milliseconds
 */
export const IDLE_LIMIT = 2000;

/**
 * @description
 * How long the editor waits before it goes on with what it does ahead, in a browser that does not tell when it has nothing else to do, in milliseconds
 */
export const IDLE_WAIT = 100;

/**
 * @description
 * How long the browser is given at most to load the parts of the editor ahead before it is asked to keep all of it, in milliseconds
 */
export const AHEAD_WAIT = 10_000;

/**
 * @description
 * How long the editor waits, before it shows, for what the browser kept of the game and for the parts that are to show at once, in milliseconds.
 * The worker starts, reads the index and the two font files in a small part of that, and the parts come from what the browser kept of the editor.
 * What takes longer is not waited for: the editor shows in outline and without them, and takes each when it arrives.
 */
export const START_WAIT = 1500;

/**
 * @description
 * How long the browser is given at most to get what it could not, before the editor is reloaded for it, in milliseconds
 */
export const REFRESH_WAIT = 3000;

/**
 * @description
 * How long the browser is given at most to keep the projects once the editor failed, before the page is loaded again, in milliseconds
 */
export const FAILURE_WAIT = 3000;
