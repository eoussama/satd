import type { TPawnProperty } from "../enums/index.ts";
import type { IPawnExportOptions } from "../types/index.ts";

import { EAccentStyle, EColorStyle, EFloatStyle, ELineEnding, EPawnProperty, EPawnTarget, ESetterPolicy, EVariableShape } from "../enums/index.ts";



/**
 * @description
 * How TextDraws are written when nothing else is asked: for open.mp, one named variable each, declared,
 * outside any function, with the setters that differ from the engine's defaults, floats in their shortest
 * form, colors in hexadecimal and accented letters as escapes.
 * The long name of the setter of a preview's vehicle colors is written, since it is the one open.mp's own
 * compiler and standard library take without a warning: the library declares it whenever the compiler keeps
 * more than 31 characters of a name, which open.mp's does, and marks the short one as deprecated there.
 */
export const DEFAULT_EXPORT_OPTIONS: IPawnExportOptions = {
  target: EPawnTarget.OPEN_MP,
  longNames: true,
  setters: ESetterPolicy.CHANGED,
  variables: EVariableShape.NAMED,
  globalArray: "GlobalTextDraws",
  playerArray: "PlayerTextDraws",
  declarations: true,
  functions: false,
  functionName: "TextDraws",
  floatStyle: EFloatStyle.SHORTEST,
  decimals: 3,
  colorStyle: EColorStyle.HEX,
  accents: EAccentStyle.ESCAPED,
  indent: "\t",
  lineEnding: ELineEnding.LF,
  explicit: {},
  verbatim: {},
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
