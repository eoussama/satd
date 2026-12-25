import type { TGamePart } from "../enums/index.ts";

import { EGamePart } from "../enums/index.ts";



/**
 * @description
 * Where the game keeps the widths of its glyphs.
 * Like every path here it is counted from the game's own folder, as the game writes it, with a slash between its names.
 */
export const FONT_DATA_PATH = "data/fonts.dat";

/**
 * @description
 * Where the game keeps the two sheets its glyphs are cut from
 */
export const FONT_SHEETS_PATH = "models/fonts.txd";

/**
 * @description
 * Where the game keeps the pictures of the buttons a token can draw
 */
export const BUTTONS_PATH = "models/pcbtns.txd";

/**
 * @description
 * Where the game keeps the dictionary of its HUD, which the client takes the sprites of the library hud from
 */
export const HUD_PATH = "models/hud.txd";

/**
 * @description
 * Where the game keeps the dictionary of its particles, which a sprite can name as the library particle
 */
export const PARTICLE_PATH = "models/particle.txd";

/**
 * @description
 * The folder the client looks in for the file of a sprite library the game does not already have
 */
export const LIBRARY_FOLDER = "models/txd";

/**
 * @description
 * What the client adds to the name of a sprite library to make the name of its file
 */
export const LIBRARY_EXTENSION = ".txd";

/**
 * @description
 * Where SA-MP keeps the dictionary of the library samaps
 */
export const SAMAPS_PATH = "SAMP/samaps.txd";

/**
 * @description
 * Where SA-MP keeps the dictionary of the library vehicleprev
 */
export const VEHICLE_PREVIEW_PATH = "SAMP/vehicles128.txd";

/**
 * @description
 * The archives the models of the previews are packed in: the game's two, and the one SA-MP adds for its own objects
 */
export const MODEL_ARCHIVE_PATHS: ReadonlyArray<string> = ["models/gta3.img", "models/gta_int.img", "SAMP/SAMP.img"];

/**
 * @description
 * The files each thing the editor reads is made of, by the place each has in the game's folder.
 * The sprite libraries that come with the game are these two and every file of the folder of libraries.
 */
export const GAME_PART_PATHS: Readonly<Record<TGamePart, ReadonlyArray<string>>> = {
  [EGamePart.FONT_DATA]: [FONT_DATA_PATH],
  [EGamePart.FONT_SHEETS]: [FONT_SHEETS_PATH],
  [EGamePart.SPRITES]: [HUD_PATH, PARTICLE_PATH],
  [EGamePart.BUTTONS]: [BUTTONS_PATH],
  [EGamePart.SAMP_SPRITES]: [SAMAPS_PATH, VEHICLE_PREVIEW_PATH],
  [EGamePart.MODELS]: MODEL_ARCHIVE_PATHS,
};
