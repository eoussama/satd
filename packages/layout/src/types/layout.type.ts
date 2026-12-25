import type { TNullable } from "@eoussama/core";
import type { IPreview, TColor } from "@satd/model";

import type { ELayoutKind } from "../enums/index.ts";
import type { IBox } from "./box.type.ts";
import type { IFontBuffer } from "./font-buffer.type.ts";
import type { ILine } from "./line.type.ts";
import type { TPrintSheet } from "./print-sheet.type.ts";
import type { IPrint } from "./print.type.ts";
import type { IRectangle } from "./rectangle.type.ts";
import type { ISpriteName } from "./sprite-name.type.ts";
import type { ITextExtent } from "./text-extent.type.ts";



/**
 * @description
 * Where the game puts a TextDraw the client draws as text on a screen: its lines, every glyph of them, and its box.
 * A sprite or a model preview that holds no texture slot is drawn that way too.
 * Its prints, its bounds and its extent are worked out the first time each is read, and kept from then on.
 */
export interface ITextLayout {

  /**
   * @description
   * What the TextDraw is drawn as: text
   */
  readonly kind: typeof ELayoutKind.TEXT;

  /**
   * @description
   * The sheet every glyph of the text is cut from. For the text of a sprite or of a model preview
   * without a texture slot it is the font, which the game has no sheet for: no glyph of such a text is laid out.
   */
  readonly sheet: TPrintSheet;

  /**
   * @description
   * The lines the text breaks into, from the top one down.
   * There are none for a text the game draws nothing of.
   */
  readonly lines: ReadonlyArray<ILine>;

  /**
   * @description
   * What the game prints for the lines, in the order it writes it: for each line its copies, then the line itself
   */
  readonly prints: ReadonlyArray<IPrint>;

  /**
   * @description
   * The box behind the text, or null when the TextDraw uses none or the game draws nothing of its text.
   * The game draws it before the text.
   */
  readonly box: TNullable<IBox>;

  /**
   * @description
   * Where a click on the TextDraw lands, or null when it is not selectable or the client stores no area for it
   */
  readonly clickArea: TNullable<IRectangle>;

  /**
   * @description
   * The smallest rectangle that holds everything the TextDraw draws: its glyphs, their copies, its buttons and its box.
   * It is null when the TextDraw draws nothing.
   */
  readonly bounds: TNullable<IRectangle>;

  /**
   * @description
   * What shows of the text, all of it and line by line, with every glyph as wide as it is
   */
  readonly extent: ITextExtent;

  /**
   * @description
   * The game's font buffer once the text is printed, which is what the next TextDraw the game prints finds.
   * It is the buffer the text found when the game prints nothing of it.
   */
  readonly buffer: IFontBuffer;
}

/**
 * @description
 * Where the game puts a sprite on a screen, and what it shows there
 */
export interface ISpriteLayout {

  /**
   * @description
   * What the TextDraw is drawn as: a sprite
   */
  readonly kind: typeof ELayoutKind.SPRITE;

  /**
   * @description
   * The rectangle the whole texture is stretched over.
   * The corners of the texture stay tied to its corners, so a rectangle that is turned around shows the texture mirrored.
   */
  readonly rectangle: IRectangle;

  /**
   * @description
   * The color every texel of the texture is multiplied by, alpha included
   */
  readonly color: TColor;

  /**
   * @description
   * The library and the texture the text of the sprite names, or null when the client loads no texture for it.
   * Nothing is drawn then, and nothing either when the library or the texture does not exist.
   */
  readonly name: TNullable<ISpriteName>;

  /**
   * @description
   * Where a click on the TextDraw lands, or null when it is not selectable
   */
  readonly clickArea: TNullable<IRectangle>;

  /**
   * @description
   * The rectangle of the sprite with its left edge left of its right one and its top above its bottom:
   * the place it takes on the screen, whichever way it is turned
   */
  readonly bounds: IRectangle;
}

/**
 * @description
 * Where the game puts a model preview on a screen, and what it shows there
 */
export interface IPreviewLayout {

  /**
   * @description
   * What the TextDraw is drawn as: a model preview
   */
  readonly kind: typeof ELayoutKind.PREVIEW;

  /**
   * @description
   * The rectangle the picture of the model is stretched over. The picture itself is square.
   */
  readonly rectangle: IRectangle;

  /**
   * @description
   * The color every texel of the picture is multiplied by, alpha included
   */
  readonly color: TColor;

  /**
   * @description
   * The color the model is drawn on, alpha included
   */
  readonly backgroundColor: TColor;

  /**
   * @description
   * What the picture shows, as the client reads it: the model and the vehicle colors as signed 16-bit numbers,
   * the rotation and the zoom as 32-bit floats
   */
  readonly preview: IPreview;

  /**
   * @description
   * Where a click on the TextDraw lands, or null when it is not selectable
   */
  readonly clickArea: TNullable<IRectangle>;

  /**
   * @description
   * The rectangle of the preview with its left edge left of its right one and its top above its bottom:
   * the place it takes on the screen, whichever way it is turned
   */
  readonly bounds: IRectangle;
}

/**
 * @description
 * Where the game puts a TextDraw on a screen, whichever of the three things it is drawn as
 */
export type TLayout = ITextLayout | ISpriteLayout | IPreviewLayout;
