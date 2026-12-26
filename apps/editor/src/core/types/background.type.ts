import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";

import type { TBackground } from "../enums/background.enum.ts";



/**
 * @description
 * What the game's screen shows behind the TextDraws of a project. It is the editor's and not the game's:
 * it is saved with the project and never exported.
 */
export interface IBackground {

  /**
   * @description
   * What the screen shows
   */
  readonly kind: TBackground;

  /**
   * @description
   * The color the screen is filled with when it shows one color, as the model writes a color: 0xRRGGBBAA.
   * It is kept while the screen shows something else, so that the color is the same when it is chosen again.
   * A screen hides all of what lies behind it, so the color is drawn solid whatever its alpha.
   */
  readonly color: TColor;

  /**
   * @description
   * Which picture of San Andreas the screen shows while it shows a picture, by its name, or nothing for a picture of the user's own.
   * It is kept as it is even when this version of the editor has no picture of that name.
   */
  readonly scene?: TNullable<string>;
}

/**
 * @description
 * A picture of San Andreas that comes with the editor
 */
export interface IScene {

  /**
   * @description
   * What a project keeps of it, and what its files are named after
   */
  readonly name: string;

  /**
   * @description
   * What it is called
   */
  readonly title: string;

  /**
   * @description
   * What else people look for it by, for the command menu
   */
  readonly words: string;
}

/**
 * @description
 * The picture a project is laid over, as the browser decoded it
 */
export interface IBackdropPicture {

  /**
   * @description
   * What the file of the picture was called
   */
  readonly name: string;

  /**
   * @description
   * How many pixels wide the picture is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall the picture is
   */
  readonly height: number;

  /**
   * @description
   * The picture, as a canvas draws it
   */
  readonly image: CanvasImageSource;

  /**
   * @description
   * Whether it covers the screen with its middle, and is cut where the screen has another shape, as a picture of San Andreas is.
   * One of the user's own is stretched over the screen, as the game stretches its frame.
   */
  readonly isCover?: boolean;
}
