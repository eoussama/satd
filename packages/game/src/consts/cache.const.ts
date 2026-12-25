import type { IGameCache, IGameModels } from "../types/index.ts";



/**
 * @description
 * What has been made of a game for its model previews before anything was: nothing
 */
export const EMPTY_GAME_MODELS: IGameModels = {
  folder: null,
  archives: new Map(),
  definitions: null,
  bounds: new Map(),
  animations: new Map(),
  vehicleTextures: null,
  models: new Map(),
  previews: new Map(),
};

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
  models: EMPTY_GAME_MODELS,
};
