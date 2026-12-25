import type { TSpriteSource } from "../enums/index.ts";

import { ESpriteLibrary } from "@satd/model";

import { ESpriteSource } from "../enums/index.ts";



/**
 * @description
 * Where the client takes the dictionary of each of the three libraries it has one of its own for, under the name
 * the model knows the library by. The client compares the name of a library with them exactly, in small letters:
 * HUD is not hud.
 */
export const SPRITE_LIBRARIES: ReadonlyMap<string, TSpriteSource> = new Map([
  [ESpriteLibrary.HUD, ESpriteSource.HUD],
  [ESpriteLibrary.SAMAPS, ESpriteSource.SAMAPS],
  [ESpriteLibrary.VEHICLE_PREVIEW, ESpriteSource.VEHICLE_PREVIEW],
]);
