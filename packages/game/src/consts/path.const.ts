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
 * The list of files the game reads first, which names the definition files of the weapons, the vehicles and the skins
 */
export const DEFAULT_LIST_PATH = "data/default.dat";

/**
 * @description
 * The definition files that list names in the stock game and in the one the client serves, for a folder without the list
 */
export const DEFAULT_DEFINITION_PATHS: ReadonlyArray<string> = ["data/default.ide", "data/vehicles.ide", "data/peds.ide"];

/**
 * @description
 * The list of files the game reads second, which names the definition files of the objects of the map
 */
export const MAP_LIST_PATH = "data/gta.dat";

/**
 * @description
 * The definition file of the objects SA-MP adds. The client has the game read it after the game's own.
 */
export const SAMP_DEFINITIONS_PATH = "SAMP/samp.ide";

/**
 * @description
 * The definition file SA-MP leaves to the player, which is empty as it is installed. The client has it read last.
 */
export const CUSTOM_DEFINITIONS_PATH = "SAMP/custom.ide";

/**
 * @description
 * Where the game keeps how its vehicles are built and handled, which says how far away a preview of one stands
 */
export const HANDLING_PATH = "data/handling.cfg";

/**
 * @description
 * Where the game keeps the colors each model of vehicle comes in, which one with no colors set is painted with
 */
export const VEHICLE_PAINTS_PATH = "data/carcols.dat";

/**
 * @description
 * Where the game keeps the textures every vehicle shares
 */
export const VEHICLE_TEXTURES_PATH = "models/generic/vehicle.txd";

/**
 * @description
 * Where the game keeps which animations a skin of each group has
 */
export const ANIMATION_GROUPS_PATH = "data/animgrp.dat";

/**
 * @description
 * Where the game keeps the animations of peds, which nearly every skin stands in one of
 */
export const ANIMATIONS_PATH = "anim/ped.ifp";

/**
 * @description
 * The archives the models of the previews are packed in: the game's two, and the one SA-MP adds for its own objects.
 * A preview may need more files than these: see PREVIEW_PATHS.
 */
export const MODEL_ARCHIVE_PATHS: ReadonlyArray<string> = ["models/gta3.img", "models/gta_int.img", "SAMP/SAMP.img"];

/**
 * @description
 * The archives a model, a texture dictionary, a collision file or an animation file is looked for in,
 * in the order the client has the game read them. The first that has a file of a name is the one it is taken from.
 * The order is that of the two lists the client serves the game from inside itself. It is not that of the player's
 * own data/gta.dat, which a game that runs the client never reads. The archive of cutscenes comes last:
 * some of the objects SA-MP adds have their textures from the game's scenes.
 * See "Which archives" in docs/models.md.
 */
export const CLIENT_ARCHIVE_PATHS: ReadonlyArray<string> = ["SAMP/CUSTOM.img", "SAMP/SAMP.img", "models/gta3.img", "models/gta_int.img", "SAMP/SAMPCOL.img", "models/cutscene.img"];

/**
 * @description
 * The archives that hold collision files in a whole game with SA-MP, where the bounds of the objects are
 */
export const COLLISION_ARCHIVE_PATHS: ReadonlyArray<string> = ["models/gta3.img", "models/gta_int.img", "SAMP/SAMPCOL.img"];

/**
 * @description
 * Every file a model preview can need that is known by its name, by the place each has in the game's folder.
 * The two lists name more definition files, which lie under data/maps and end in .ide,
 * and no list but the player's own says which.
 */
export const PREVIEW_PATHS: ReadonlyArray<string> = [
  ...CLIENT_ARCHIVE_PATHS,
  VEHICLE_TEXTURES_PATH,
  DEFAULT_LIST_PATH,
  ...DEFAULT_DEFINITION_PATHS,
  MAP_LIST_PATH,
  SAMP_DEFINITIONS_PATH,
  CUSTOM_DEFINITIONS_PATH,
  HANDLING_PATH,
  VEHICLE_PAINTS_PATH,
  ANIMATION_GROUPS_PATH,
  ANIMATIONS_PATH,
];

/**
 * @description
 * The files each thing the editor reads is made of, by the place each has in the game's folder.
 * The sprite libraries that come with the game are these two and every file of the folder of libraries,
 * and a model preview needs more than its archives, which PREVIEW_PATHS lists.
 */
export const GAME_PART_PATHS: Readonly<Record<TGamePart, ReadonlyArray<string>>> = {
  [EGamePart.FONT_DATA]: [FONT_DATA_PATH],
  [EGamePart.FONT_SHEETS]: [FONT_SHEETS_PATH],
  [EGamePart.SPRITES]: [HUD_PATH, PARTICLE_PATH],
  [EGamePart.BUTTONS]: [BUTTONS_PATH],
  [EGamePart.SAMP_SPRITES]: [SAMAPS_PATH, VEHICLE_PREVIEW_PATH],
  [EGamePart.MODELS]: MODEL_ARCHIVE_PATHS,
};
