import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { THandle } from "@satd/snap";
import type { IInsets, IRect, ISize } from "@satd/viewport";

import type { TResizeForm } from "../enums/resize-form.enum.ts";



/**
 * @description
 * What of an axis is told apart: whether something holds across, and whether it holds down
 */
export interface IAxisFlags {

  /**
   * @description
   * Whether it holds on the x axis
   */
  readonly x: boolean;

  /**
   * @description
   * Whether it holds on the y axis
   */
  readonly y: boolean;
}

/**
 * @description
 * What the letters of a text take on a screen, counted from where the text is anchored: its position, in pixels of the screen
 */
export interface ILettersExtent {

  /**
   * @description
   * The rectangle around the letters and the buttons of every line, without their shadow or outline.
   * It starts from the position of the text, which is its origin.
   */
  readonly rect: IRect;

  /**
   * @description
   * Whether the text has a button, whose width goes with the height of the letters and not with their width
   */
  readonly hasButtons: boolean;
}

/**
 * @description
 * The rectangle of a TextDraw as its handles see it: what they resize, how far from that they stand, and which there are
 */
export interface IResizeFrame {

  /**
   * @description
   * What the rectangle is made of
   */
  readonly form: TResizeForm;

  /**
   * @description
   * The rectangle a handle resizes, in world units: the place and the size the numbers of the TextDraw give it.
   * It is the right way around, whichever way the TextDraw is turned.
   */
  readonly rect: IRect;

  /**
   * @description
   * How far what the game draws reaches past that rectangle on each side, in world units: the pixels it adds around a box,
   * or the shadow or the outline of letters. They are not resized with it. One below zero stops short of the rectangle.
   */
  readonly margin: IInsets;

  /**
   * @description
   * Whether the TextDraw is turned around on each axis: its position is then at the right or at the bottom of the rectangle
   */
  readonly mirrored: IAxisFlags;

  /**
   * @description
   * The handles that change something of the TextDraw, clockwise from the top left corner.
   * One that would change nothing the game has is not there.
   */
  readonly handles: ReadonlyArray<THandle>;
}

/**
 * @description
 * A resize asked for by a handle: the rectangle it leaves, and what was held to
 */
export interface IResizeChange {

  /**
   * @description
   * The handle that is dragged
   */
  readonly handle: THandle;

  /**
   * @description
   * What the rectangle of the frame is to become, in world units. Its width or its height is below zero
   * once an edge was dragged past the one across from it.
   */
  readonly rect: IRect;

  /**
   * @description
   * Whether everything scales as one: a picture keeps the ratio of its sides, and a text the one of its letters
   */
  readonly keepRatio: boolean;

  /**
   * @description
   * Whether the middle of the rectangle stays where it is, and not the edge across from the one that is dragged
   */
  readonly fromCenter: boolean;

  /**
   * @description
   * On which axes the dragged edge caught on something. It then lands right on it, and no number is rounded for the sake of reading well.
   */
  readonly caught: IAxisFlags;
}

/**
 * @description
 * What a resize is worked out on
 */
export interface IResizeContext {

  /**
   * @description
   * The target screen, in pixels
   */
  readonly screen: ISize;

  /**
   * @description
   * The widths of the glyphs in force
   */
  readonly data: IFontData;

  /**
   * @description
   * The step the positions and the text sizes a drag leaves are rounded to, in canvas units, or null when they are not rounded
   */
  readonly step: TNullable<number>;
}
