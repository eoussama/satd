import type { IGameIndex } from "../types/game.type.ts";



/**
 * @description
 * The version of the format the index of the game's files is kept in.
 * It goes up when the format changes in a way an older build cannot read.
 */
export const GAME_INDEX_VERSION: IGameIndex["version"] = 1;

/**
 * @description
 * The key the index of the game's files is kept under, in the store of the game
 */
export const GAME_INDEX_KEY = "index";

/**
 * @description
 * What stands before the place of a file of the game in the key the file is kept under, in the store of the game
 */
export const GAME_FILE_PREFIX = "file:";

/**
 * @description
 * The key the handle of the game's folder is kept under, in the store of the game, where the browser gave one
 */
export const GAME_FOLDER_KEY = "folder";

/**
 * @description
 * How long the editor waits for what the browser kept of the game before it shows, in milliseconds.
 * The worker starts, reads the index and the two font files in a small part of that. A browser that takes longer
 * is not waited for: the editor shows in outline, and takes what was kept when it arrives.
 */
export const GAME_RESTORE_WAIT = 1500;
