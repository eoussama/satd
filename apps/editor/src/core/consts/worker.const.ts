/**
 * @description
 * What the file of the service worker is called. The build writes it at its root, and the editor registers it from there.
 */
export const WORKER_FILE = "sw.js";

/**
 * @description
 * What the name of each cache of the worker starts with, before the version of the build the cache keeps.
 * It tells the caches of the editor from any other cache of the same address.
 */
export const CACHE_PREFIX = "satd-";

/**
 * @description
 * What a window that no worker serves tells the one that serves the editor, to be served by it like every other window
 */
export const SERVE_MESSAGE = "satd:serve";

/**
 * @description
 * What a window tells the worker that waits, to have it take over from the one that serves the editor
 */
export const TAKE_OVER_MESSAGE = "satd:take-over";

/**
 * @description
 * What the worker that waits answers a window that asked it to take over, when it does not: other windows are open
 */
export const HELD_MESSAGE = "satd:held";

/**
 * @description
 * How long the editor goes without looking for a new version of itself, in milliseconds.
 * It looks when it opens, and again when its window comes back and it has not looked for this long.
 */
export const UPDATE_LOOK_INTERVAL = 3_600_000;

/**
 * @description
 * What the cache is called the pictures of San Andreas are kept in once they were picked. It is no version's: they stay as a new one comes.
 */
export const PICTURE_CACHE = `${CACHE_PREFIX}pictures`;
