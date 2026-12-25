import type { TNullable } from "@eoussama/core";
import type { IRectangle } from "@satd/layout";
import type { TColor } from "@satd/model";
import type { ICamera, IPoint, IRect, ISize } from "@satd/viewport";

import type { IScreen } from "./screen.type.ts";



/**
 * @description
 * A game screen as it sits in the world: the pixels of the screen, stretched over a rectangle of the world.
 * Several can sit side by side, such as the same document at two resolutions.
 */
export interface ILayer {

  /**
   * @description
   * The screen to show
   */
  readonly screen: IScreen;

  /**
   * @description
   * The rectangle of the world it covers. Its pixels are spread over it evenly, each axis on its own,
   * so a rectangle of another shape than the screen stretches them.
   */
  readonly rect: IRect;
}

/**
 * @description
 * The checkerboard that shows where a screen hides only a part of what lies behind it, or nothing at all.
 * Its squares keep their size on the display whatever the zoom, and move with the screen.
 */
export interface ICheckerboard {

  /**
   * @description
   * The color of the square at the top left corner of a screen, and of every other one from it
   */
  readonly light: TColor;

  /**
   * @description
   * The color of the squares between them
   */
  readonly dark: TColor;

  /**
   * @description
   * The side of a square, in screen pixels as the camera counts them. It is drawn a whole number of device pixels wide.
   */
  readonly size: number;
}

/**
 * @description
 * The grid that outlines every pixel of a screen once the pixels are large enough to tell apart
 */
export interface IPixelGrid {

  /**
   * @description
   * The color of its lines, which are one device pixel wide. Its alpha is how much of a line shows.
   */
  readonly color: TColor;

  /**
   * @description
   * How many device pixels a pixel of a screen has to take, across and down, for the grid to show on that screen
   */
  readonly from: number;
}

/**
 * @description
 * What is drawn on the canvas: the world as a camera shows it, with the game screens that sit in it
 */
export interface IView {

  /**
   * @description
   * The camera the world is looked at from
   */
  readonly camera: ICamera;

  /**
   * @description
   * The size of the viewport, in screen pixels as the camera counts them: the size of the drawing buffer
   * of the canvas divided by how many device pixels a screen pixel takes
   */
  readonly viewport: ISize;

  /**
   * @description
   * The color of the canvas where no screen is
   */
  readonly background: TColor;

  /**
   * @description
   * The screens, from the one that lies at the bottom to the one that lies on top
   */
  readonly layers: ReadonlyArray<ILayer>;

  /**
   * @description
   * The checkerboard behind every screen, or null for none
   */
  readonly checkerboard: TNullable<ICheckerboard>;

  /**
   * @description
   * The pixel grid over every screen, or null for none
   */
  readonly grid: TNullable<IPixelGrid>;
}

/**
 * @description
 * Where a screen lands on the canvas, in device pixels counted from the top left corner of the canvas
 */
export interface IPlacement {

  /**
   * @description
   * Where the top left corner of the screen lands. It is a whole device pixel when the screen is snapped.
   */
  readonly origin: IPoint;

  /**
   * @description
   * How many device pixels a pixel of the screen takes, across and down
   */
  readonly scale: IPoint;

  /**
   * @description
   * The device pixels the screen can show in, as whole numbers, cut off at the edges of the canvas
   */
  readonly bounds: IRectangle;
}
