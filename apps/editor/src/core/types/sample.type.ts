import type { TNullable } from "@eoussama/core";
import type { INamedColor, TColor } from "@satd/model";
import type { IPoint } from "@satd/viewport";

import type { TSampleKind } from "../enums/sample-kind.enum.ts";



/**
 * @description
 * A color that was taken from the screen, to be given to something
 */
export interface ITakenColor {

  /**
   * @description
   * The color. One that only shows is opaque.
   */
  readonly color: TColor;

  /**
   * @description
   * Whether a TextDraw was given it, which has its alpha count. One that only shows, as a pixel of a picture, has none,
   * and whatever it is given to keeps the alpha it has.
   */
  readonly isGiven: boolean;

  /**
   * @description
   * Which color of a palette it follows there, for whatever it is given to to follow it too. It is left out for one that follows none:
   * a color that only happens to be the same is not one of a palette.
   */
  readonly named?: INamedColor | undefined;
}

/**
 * @description
 * What the color picker points at
 */
export interface ISample {

  /**
   * @description
   * The pixel of the game's screen, by its column and its row
   */
  readonly pixel: IPoint;

  /**
   * @description
   * What the color is of
   */
  readonly kind: TSampleKind;

  /**
   * @description
   * What that is called: the name of the TextDraw, or of the part of the HUD, and an empty text for anything else
   */
  readonly name: string;

  /**
   * @description
   * The color, or null where there is none to take
   */
  readonly taken: TNullable<ITakenColor>;

  /**
   * @description
   * Whether there is a color and the browser keeps it to itself
   */
  readonly isKept: boolean;
}

/**
 * @description
 * What a color is taken for, where the color picker was taken up from a color and not for what is selected
 */
export interface IColorGoal {

  /**
   * @description
   * What a click does then, in a few words, for the status bar and for a screen reader
   */
  readonly hint: string;

  /**
   * @description
   * Give it the color
   *
   * @param taken - The color
   */
  readonly give: (taken: ITakenColor) => void;

  /**
   * @description
   * What has the keys again once a color was taken or the tool was put down, or null for the canvas
   */
  readonly back: TNullable<HTMLElement>;
}

/**
 * @description
 * Tells what a color is for that is taken from the canvas, once it is known what has the keys again after that
 *
 * @param back - What has them, which is what the picker of the color opens from
 * @returns What it is for
 */
export type TGoalMaker = (back: IColorGoal["back"]) => IColorGoal;
