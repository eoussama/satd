import type { TPawnProperty } from "../enums/index.ts";
import type { IPawnExportOptions } from "../types/index.ts";

import { EAccentStyle, EColorStyle, EFloatStyle, ELineEnding, EPawnProperty, EPawnTarget, ESetterPolicy, EVariableShape } from "../enums/index.ts";



/**
 * @description
 * How TextDraws are written when nothing else is asked: for open.mp, one named variable each, declared,
 * outside any function, with the setters that differ from the engine's defaults, floats in their shortest
 * form, colors in hexadecimal and accented letters as escapes, and the names of groups over what is in them.
 * The long name of the setter of a preview's vehicle colors is written, since it is the one open.mp's own
 * compiler and standard library take without a warning: the library declares it whenever the compiler keeps
 * more than 31 characters of a name, which open.mp's does, and marks the short one as deprecated there.
 * For SA-MP the setters of what its server's defaults are not known for are written out,
 * since a setter may be left out only when its value is known to be the server's own.
 */
export const DEFAULT_EXPORT_OPTIONS: IPawnExportOptions = {
  target: EPawnTarget.OPEN_MP,
  longNames: true,
  setters: ESetterPolicy.CHANGED,
  unknownDefaults: true,
  variables: EVariableShape.NAMED,
  globalArray: "GlobalTextDraws",
  playerArray: "PlayerTextDraws",
  declarations: true,
  functions: false,
  functionName: "TextDraws",
  gamemode: false,
  hoverColor: 0xFFFFFFFF,
  comments: true,
  floatStyle: EFloatStyle.SHORTEST,
  decimals: 3,
  colorStyle: EColorStyle.HEX,
  accents: EAccentStyle.ESCAPED,
  indent: "\t",
  lineEnding: ELineEnding.LF,
  explicit: {},
  verbatim: {},
  defines: [],
  named: {},
  pieces: {},
  taken: [],
  homes: {},
  design: [],
  groups: [],
};

/**
 * @description
 * How many characters of a line the compiler reads, the ending of the line among them and lines joined by
 * a backslash counted together. It has 4095 places for a line and keeps the last for the mark that ends one.
 * A line that is longer with its ending does not compile.
 */
export const MAX_LINE_LENGTH = 4094;

/**
 * @description
 * How many characters of the name of a group are written in a comment. A name can be any text, and a line has an end.
 */
export const MAX_COMMENT_LENGTH = 100;

/**
 * @description
 * What the SA-MP 0.3.7 server is not known to give a TextDraw before a setter is called:
 * whether it can be clicked, and what it shows as a model preview.
 * Its source is not public, and the older SA-MP server whose source is has neither selection nor previews.
 * The defaults the model holds for them were read in open.mp's server.
 */
export const SAMP_UNKNOWN_DEFAULTS: ReadonlyArray<TPawnProperty> = [
  EPawnProperty.SELECTABLE,
  EPawnProperty.PREVIEW_MODEL,
  EPawnProperty.PREVIEW_ROTATION,
  EPawnProperty.PREVIEW_VEHICLE_COLORS,
];

/**
 * @description
 * What the game reads of a TextDraw that draws text
 */
export const TEXT_PROPERTIES: ReadonlyArray<TPawnProperty> = [
  EPawnProperty.LETTER_SIZE,
  EPawnProperty.TEXT_SIZE,
  EPawnProperty.ALIGNMENT,
  EPawnProperty.COLOR,
  EPawnProperty.USE_BOX,
  EPawnProperty.BOX_COLOR,
  EPawnProperty.SHADOW,
  EPawnProperty.OUTLINE,
  EPawnProperty.BACKGROUND_COLOR,
  EPawnProperty.FONT,
  EPawnProperty.PROPORTIONAL,
  EPawnProperty.SELECTABLE,
];

/**
 * @description
 * What the game reads of a sprite: its size, its tint, its font and whether it can be clicked
 */
export const SPRITE_PROPERTIES: ReadonlyArray<TPawnProperty> = [
  EPawnProperty.TEXT_SIZE,
  EPawnProperty.COLOR,
  EPawnProperty.FONT,
  EPawnProperty.SELECTABLE,
];

/**
 * @description
 * What the game reads of a model preview: what it reads of a sprite, the color the model is drawn on,
 * and the model, its rotation and zoom, and its vehicle colors
 */
export const PREVIEW_PROPERTIES: ReadonlyArray<TPawnProperty> = [
  EPawnProperty.TEXT_SIZE,
  EPawnProperty.COLOR,
  EPawnProperty.BACKGROUND_COLOR,
  EPawnProperty.FONT,
  EPawnProperty.SELECTABLE,
  EPawnProperty.PREVIEW_MODEL,
  EPawnProperty.PREVIEW_ROTATION,
  EPawnProperty.PREVIEW_VEHICLE_COLORS,
];
