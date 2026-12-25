import { ESpriteLibrary } from "@satd/model";

import { BUTTONS_PATH, FONT_SHEETS_PATH, HUD_PATH, PARTICLE_PATH, SAMAPS_PATH, VEHICLE_PREVIEW_PATH } from "./path.const.ts";



/**
 * @description
 * The texture dictionaries the game makes from files of its own folder as it starts, and keeps for as long as it runs,
 * each under the name the game keeps it by, in small letters, with the place of its file.
 * The client looks for a dictionary the game already has before it looks for a file, so a sprite reaches each of these
 * by naming it as its library, and a file of the same name in the folder of libraries is never read.
 * The game names the dictionary of the buttons after another console than its file.
 * The game has more dictionaries, those of its archives of models among them. They are not listed:
 * no archive is read yet, and the game only has such a dictionary in memory while a model uses it.
 * See "How the client finds a library" in docs/assets.md.
 */
export const GAME_DICTIONARIES: ReadonlyMap<string, string> = new Map([
  ["hud", HUD_PATH],
  ["particle", PARTICLE_PATH],
  ["fonts", FONT_SHEETS_PATH],
  ["ps2btns", BUTTONS_PATH],
  ["vehicle", "models/generic/vehicle.txd"],
  ["fx", "models/effectsPC.txd"],
  ["grass_pc", "models/grass/plant1.txd"],
]);

/**
 * @description
 * The two libraries the client reads from files SA-MP installs, each under its exact name with the place of its file.
 * The client compares a library with these names as they are written, in small letters.
 */
export const SAMP_LIBRARIES: ReadonlyMap<string, string> = new Map([
  [ESpriteLibrary.SAMAPS, SAMAPS_PATH],
  [ESpriteLibrary.VEHICLE_PREVIEW, VEHICLE_PREVIEW_PATH],
]);
