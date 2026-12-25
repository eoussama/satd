import type { IGameCache } from "../types/index.ts";



/**
 * @description
 * What has been read of a game before anything was: nothing.
 * It is what a first reading starts from.
 */
export const EMPTY_GAME_CACHE: IGameCache = {
  files: new Map(),
  dictionaries: new Map(),
  sheets: new Map(),
  pictures: new Map(),
};
