import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { TResizeForm } from "../enums/resize-form.enum.ts";



/**
 * @description
 * A TextDraw on one axis, by its two edges: the one its position is at and the one across from it
 */
export interface IScaledSpan {

  /**
   * @description
   * Where the edge at its position is, as its numbers give it, in world units
   */
  readonly near: number;

  /**
   * @description
   * Where the edge across is, which is before the first for a TextDraw that is turned around
   */
  readonly far: number;

  /**
   * @description
   * How far what is seen of the first edge is from it, toward the end of the axis: the pixels the game adds around a box,
   * or the outline of letters. They stay what they are whatever the TextDraw is scaled by.
   */
  readonly nearMargin: number;

  /**
   * @description
   * How far what is seen of the edge across is from it, toward the end of the axis
   */
  readonly farMargin: number;
}

/**
 * @description
 * One of several TextDraws that are scaled together, as it was when the drag began
 */
export interface IScaled {

  /**
   * @description
   * The TextDraw
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * What its rectangle is made of: letters alone for every text without a box, also for one with a room of its own
   */
  readonly form: TResizeForm;

  /**
   * @description
   * Its edges across the screen
   */
  readonly x: IScaledSpan;

  /**
   * @description
   * Its edges down the screen
   */
  readonly y: IScaledSpan;

  /**
   * @description
   * How many bytes each of its lines has, which says where they break. A picture has none.
   */
  readonly lines: ReadonlyArray<number>;

  /**
   * @description
   * How wide its widest line is as the game measures it against the room the line has, in pixels.
   * It is told of letters aligned to the right alone, whose room ends at the left of the screen, and is 0 for anything else.
   */
  readonly widest: number;

  /**
   * @description
   * Whether it has a button, which is as wide as the letters are high
   */
  readonly hasButtons: boolean;
}

/**
 * @description
 * How places are scaled along an axis: one place stays or goes elsewhere, and every other keeps its distance from it, times a factor
 */
export interface IAxisScale {

  /**
   * @description
   * A place of the axis as it was, in world units
   */
  readonly from: number;

  /**
   * @description
   * Where that place is now
   */
  readonly to: number;

  /**
   * @description
   * How many times larger everything is
   */
  readonly factor: number;
}

/**
 * @description
 * How several TextDraws are scaled together. An axis nothing is scaled on is null: the numbers of that axis are left alone.
 */
export interface IScale {

  /**
   * @description
   * Across the screen
   */
  readonly x: TNullable<IAxisScale>;

  /**
   * @description
   * Down the screen
   */
  readonly y: TNullable<IAxisScale>;
}
