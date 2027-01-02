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

/**
 * @description
 * What the name of the file of a build starts with that has what the editor says in a language, before the tag of the language
 */
export const TEXTS_NAME = "texts-";

/**
 * @description
 * The name of such a file, with the tag of its language
 */
export const TEXTS_FILE = /^assets\/texts-([a-z]{2}(?:-[A-Z][A-Za-z]+)?)-[\w-]{8}\.js$/;

/**
 * @description
 * The same for a file with what the help says in a language
 */
export const HELP_NAME = "help-";

/**
 * @description
 * The name of such a file, with the tag of its language
 */
export const HELP_FILE = /^assets\/help-([a-z]{2}(?:-[A-Z][A-Za-z]+)?)-[\w-]{8}\.js$/;
