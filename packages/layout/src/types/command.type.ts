import type { IGlyphQuad, TFontSheet } from "@satd/fonts";
import type { IPreview, TColor } from "@satd/model";

import type { ECommandKind, TButton } from "../enums/index.ts";
import type { IRectangle } from "./rectangle.type.ts";
import type { ISpriteName } from "./sprite-name.type.ts";



/**
 * @description
 * Paint a rectangle in one flat color, with no texture. It is the box behind a text.
 */
export interface IRectangleCommand {

  /**
   * @description
   * What it paints: a flat rectangle
   */
  readonly kind: typeof ECommandKind.RECTANGLE;

  /**
   * @description
   * The id of the TextDraw it is painted for
   */
  readonly textdrawId: string;

  /**
   * @description
   * The rectangle to paint, in pixels. It is painted as it is, also when it is turned around.
   */
  readonly rectangle: IRectangle;

  /**
   * @description
   * The color to fill it with. It is solid at an alpha of 255, and blended over what lies behind it by any other alpha.
   */
  readonly color: TColor;
}

/**
 * @description
 * Paint a glyph: a part of one of the two font sheets, stretched over a rectangle.
 * A glyph of a line, of its shadow or of its outline is painted the same way.
 */
export interface IGlyphCommand {

  /**
   * @description
   * What it paints: a glyph
   */
  readonly kind: typeof ECommandKind.GLYPH;

  /**
   * @description
   * The id of the TextDraw it is painted for
   */
  readonly textdrawId: string;

  /**
   * @description
   * The rectangle to paint, in pixels
   */
  readonly rectangle: IRectangle;

  /**
   * @description
   * The sheet the glyph is cut from
   */
  readonly sheet: TFontSheet;

  /**
   * @description
   * The part of the sheet to stretch over the rectangle, as fractions of the sheet's width and height
   */
  readonly texture: IGlyphQuad;

  /**
   * @description
   * The color to tint the glyph with. The sheet is white, and its alpha is multiplied by the alpha of this color.
   */
  readonly color: TColor;
}

/**
 * @description
 * Paint the picture of a button of a gamepad, stretched over a rectangle
 */
export interface IButtonCommand {

  /**
   * @description
   * What it paints: the picture of a button
   */
  readonly kind: typeof ECommandKind.BUTTON;

  /**
   * @description
   * The id of the TextDraw it is painted for
   */
  readonly textdrawId: string;

  /**
   * @description
   * The rectangle to paint, in pixels
   */
  readonly rectangle: IRectangle;

  /**
   * @description
   * The button whose picture is painted
   */
  readonly button: TButton;

  /**
   * @description
   * The color to tint the picture with: white, with the alpha the text has where the button stands
   */
  readonly color: TColor;
}

/**
 * @description
 * Paint a sprite: a whole texture of a library, stretched over a rectangle
 */
export interface ISpriteCommand {

  /**
   * @description
   * What it paints: a sprite
   */
  readonly kind: typeof ECommandKind.SPRITE;

  /**
   * @description
   * The id of the TextDraw it is painted for
   */
  readonly textdrawId: string;

  /**
   * @description
   * The rectangle to paint, in pixels. The corners of the texture stay tied to its corners,
   * so a rectangle that is turned around shows the texture mirrored.
   */
  readonly rectangle: IRectangle;

  /**
   * @description
   * The library and the texture to paint. Nothing is painted when either does not exist.
   */
  readonly name: ISpriteName;

  /**
   * @description
   * The color to tint the texture with: every texel is multiplied by it, alpha included
   */
  readonly color: TColor;
}

/**
 * @description
 * Paint a model preview: the picture of a 3D model, stretched over a rectangle
 */
export interface IPreviewCommand {

  /**
   * @description
   * What it paints: a model preview
   */
  readonly kind: typeof ECommandKind.PREVIEW;

  /**
   * @description
   * The id of the TextDraw it is painted for
   */
  readonly textdrawId: string;

  /**
   * @description
   * The rectangle to paint, in pixels. The picture itself is square, and is turned around with the rectangle.
   */
  readonly rectangle: IRectangle;

  /**
   * @description
   * What the picture shows: the model, how it is turned, how far the camera stands, and the colors of a vehicle
   */
  readonly preview: IPreview;

  /**
   * @description
   * The color the model is drawn on, alpha included
   */
  readonly backgroundColor: TColor;

  /**
   * @description
   * The color to tint the picture with: every texel is multiplied by it, alpha included
   */
  readonly color: TColor;
}

/**
 * @description
 * One thing to paint on the screen, of a few plain kinds.
 * Whatever paints it needs to know nothing of TextDraws: where each rectangle goes is settled, and so is the order.
 */
export type TCommand = IRectangleCommand | IGlyphCommand | IButtonCommand | ISpriteCommand | IPreviewCommand;
