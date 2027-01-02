import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { IReadPicture } from "@satd/picture";

import type { IArea, ISize } from "./picture.type.ts";



/**
 * @description
 * A picture of how light each pixel is
 */
export interface ILights extends ISize {

  /**
   * @description
   * How light each is, from 0 to 255, row by row
   */
  readonly values: Float32Array;
}

/**
 * @description
 * A screen and the picture it is held against, in pixels of one size
 */
export interface IView {

  /**
   * @description
   * The screen over black
   */
  readonly dark: IReadPicture;

  /**
   * @description
   * The screen over white
   */
  readonly light: IReadPicture;

  /**
   * @description
   * The picture
   */
  readonly other: IReadPicture;

  /**
   * @description
   * How light each pixel of the three is
   */
  readonly lights: Readonly<Record<"dark" | "light" | "other", ILights>>;

  /**
   * @description
   * What of the canvas they show
   */
  readonly shown: IArea;

  /**
   * @description
   * How many pixels a unit of the canvas is, across and down
   */
  readonly perUnit: Readonly<Record<"x" | "y", number>>;

  /**
   * @description
   * Whether the letters are those of the game, and do not only stand in for them
   */
  readonly isReal: boolean;
}

/**
 * @description
 * Something on the screen that is looked at by itself
 */
export interface IThing {

  /**
   * @description
   * What it is called
   */
  readonly name: string;

  /**
   * @description
   * Where it is on the canvas
   */
  readonly area: IArea;

  /**
   * @description
   * Where it stands in the order of drawing
   */
  readonly order: number;

  /**
   * @description
   * What it is where it is a text, or null for anything else
   */
  readonly text: TNullable<ITextDraw>;

  /**
   * @description
   * Whether it is a rectangle of one color, as a panel, a bar and a button are
   */
  readonly isPlain: boolean;
}

/**
 * @description
 * Where a part of the screen was found in the picture
 */
export interface IFound {

  /**
   * @description
   * How much alike the two are in the place of the part, from -1 to 1
   */
  readonly here: number;

  /**
   * @description
   * How much alike they are where they are most
   */
  readonly best: number;

  /**
   * @description
   * How many pixels that is to the right
   */
  readonly x: number;

  /**
   * @description
   * How many it is down
   */
  readonly y: number;

  /**
   * @description
   * How far it is to the right, with the part of a pixel
   */
  readonly exactX: number;

  /**
   * @description
   * How far it is down, with the part of a pixel
   */
  readonly exactY: number;
}

/**
 * @description
 * How far the four edges of a rectangle are from where they are in the picture, in units of the canvas: more is farther right or down there, and null is where that cannot be told
 */
export type TEdges = Readonly<Record<"bottom" | "left" | "right" | "top", TNullable<number>>>;

/**
 * @description
 * What came of holding the colors of a part of the screen against those of the picture
 */
export interface IColorsCompared {

  /**
   * @description
   * What share of them is right, from 0 to 1, or null where there are none to go by
   */
  readonly share: TNullable<number>;

  /**
   * @description
   * The color most of the part has on the screen, as red, green and blue, and the one it has in the picture. Null where that is not known for certain.
   */
  readonly most: TNullable<readonly [own: TChannels, there: TChannels]>;
}

/**
 * @description
 * The red, the green and the blue of a color, from 0 to 255
 */
export type TChannels = readonly [red: number, green: number, blue: number];

/**
 * @description
 * How close one TextDraw, or one thing that comes ready-made, is to what the picture has in its place
 */
export interface ICompared {

  /**
   * @description
   * What it is called
   */
  readonly name: string;

  /**
   * @description
   * Where it is on the canvas
   */
  readonly area: IArea;

  /**
   * @description
   * How close it is, from 0 to 1
   */
  readonly score: number;

  /**
   * @description
   * What to change for it to be closer, none where it is right
   */
  readonly hints: ReadonlyArray<string>;

  /**
   * @description
   * Whether it is a text the picture has nothing like, in no size and no font
   */
  readonly isMissed: boolean;
}

/**
 * @description
 * What came of holding a screen against a picture
 */
export interface IComparison {

  /**
   * @description
   * How close the screen is as a whole, from 0 to 100
   */
  readonly score: number;

  /**
   * @description
   * Everything that was looked at, what is farthest off first
   */
  readonly compared: ReadonlyArray<ICompared>;

  /**
   * @description
   * The picture and the screen beside one another, with a frame around each thing that is off
   */
  readonly picture: IReadPicture;

  /**
   * @description
   * Whether the screen is under the picture there, and not at the right of it
   */
  readonly isStacked: boolean;
}
