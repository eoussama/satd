import type { TSpriteSource } from "../enums/index.ts";

import { ESpriteSource } from "../enums/index.ts";



/**
 * @description
 * The three libraries the client has a dictionary of its own for, each under its name.
 * The client compares the name of a library with them exactly, in small letters: HUD is not hud.
 */
export const SPRITE_LIBRARIES: ReadonlyMap<string, TSpriteSource> = new Map([
  ["hud", ESpriteSource.HUD],
  ["samaps", ESpriteSource.SAMAPS],
  ["vehicleprev", ESpriteSource.VEHICLE_PREVIEW],
]);
