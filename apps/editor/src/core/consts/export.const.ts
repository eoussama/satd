import type { IExportSettings, IPawnSettings, IPictureSettings } from "../types/export.type.ts";

import { DEFAULT_EXPORT_OPTIONS } from "@satd/pawn";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";



const { defines: _defines, design: _design, explicit: _explicit, groups: _groups, homes: _homes, hoverColor: _hoverColor, named: _named, pieces: _pieces, taken: _taken, verbatim: _verbatim, ...DEFAULT_OPTIONS } = DEFAULT_EXPORT_OPTIONS;

/**
 * @description
 * How a project is written as Pawn code until the user asks for something else: the way the pawn package writes code by itself,
 * with what an import could not work out written back, and only the setters a TextDraw needs
 */
export const DEFAULT_PAWN_SETTINGS: IPawnSettings = { ...DEFAULT_OPTIONS, paletteColors: EPaletteColors.VALUES, keepsArguments: true, keepsSetters: false };

/**
 * @description
 * How a project is painted as a picture until the user asks for something else: at its target screen, with its background and nothing of the HUD
 */
export const DEFAULT_PICTURE_SETTINGS: IPictureSettings = { scale: null, background: true, hud: false };

/**
 * @description
 * How a project is exported until the user asks for something else
 */
export const DEFAULT_EXPORT_SETTINGS: IExportSettings = { pawn: DEFAULT_PAWN_SETTINGS, picture: DEFAULT_PICTURE_SETTINGS, read: {} };

/**
 * @description
 * How many times larger than the canvas a picture can be at most: 5120 by 3584 pixels
 */
export const PICTURE_SCALE_MAX = 8;

/**
 * @description
 * How many TextDraws a script has to have for it to take a while to write. The 2304 a player can be shown take a tenth of a second at worst.
 */
export const LONG_SCRIPT = 500;

/**
 * @description
 * How long a change has to rest before a script that takes a while is written again, in milliseconds,
 * so that it is not written for each letter that is typed or for each move of a drag
 */
export const WRITING_DELAY = 150;

/**
 * @description
 * How long the canvas may be kept waiting for the code of a long script to be written at once, in milliseconds
 */
export const WRITING_SLICE = 8;

/**
 * @description
 * How long it may be for the code of a short one, which a computer has to be slow for: seeing it go along is worth a frame now and then
 */
export const WRITING_SLICE_SHORT = 32;

/**
 * @description
 * How much of the time may go into writing the code while a change goes on, as one part in so many:
 * after each time it is written, it is left alone for this many times as long as that took
 */
export const WRITING_SHARE = 10;

/**
 * @description
 * How many times in a row a short script may take longer to write than the canvas waits, before its changes are written only once they are over.
 * Once says nothing: the first of anything is slow. A long script is told by the first.
 */
export const WRITING_MISSES = 3;
