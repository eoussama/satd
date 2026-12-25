import type { IExportSettings, IPawnSettings, IPictureSettings } from "../types/export.type.ts";

import { DEFAULT_EXPORT_OPTIONS } from "@satd/pawn";



const { explicit: _explicit, verbatim: _verbatim, ...DEFAULT_OPTIONS } = DEFAULT_EXPORT_OPTIONS;

/**
 * @description
 * How a project is written as Pawn code until the user asks for something else: the way the pawn package writes code by itself,
 * with what an import could not work out written back, and only the setters a TextDraw needs
 */
export const DEFAULT_PAWN_SETTINGS: IPawnSettings = { ...DEFAULT_OPTIONS, keepsArguments: true, keepsSetters: false };

/**
 * @description
 * How a project is painted as a picture until the user asks for something else: at its target screen, with its background
 */
export const DEFAULT_PICTURE_SETTINGS: IPictureSettings = { scale: null, background: true };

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
