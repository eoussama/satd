import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";
import type { ICamera, IRect, ISize } from "@satd/viewport";

import type { ICheckerboard, IPixelGrid } from "../../src/types/view.type.ts";
import type { TSceneName } from "./names.ts";



/**
 * @description
 * A pixel the renderer and the software paint give different values
 */
export interface IPlace {

  /**
   * @description
   * Its column
   */
  readonly x: number;

  /**
   * @description
   * Its row
   */
  readonly y: number;

  /**
   * @description
   * What the software paint gives it: red, green, blue and alpha
   */
  readonly software: ReadonlyArray<number>;

  /**
   * @description
   * What the renderer gives it
   */
  readonly renderer: ReadonlyArray<number>;
}

/**
 * @description
 * How two paints of one scene compare
 */
export interface IComparison {

  /**
   * @description
   * How many channels were compared: four for each pixel
   */
  readonly channels: number;

  /**
   * @description
   * How many channels differ
   */
  readonly differing: number;

  /**
   * @description
   * How many pixels have a channel that differs
   */
  readonly pixels: number;

  /**
   * @description
   * The most any channel differs by, in levels of 255
   */
  readonly most: number;

  /**
   * @description
   * The first pixels that differ, row by row from the top left
   */
  readonly places: ReadonlyArray<IPlace>;
}

/**
 * @description
 * What painting a scene with the renderer and with the software paint gives
 */
export interface IPaintOutcome extends IComparison {

  /**
   * @description
   * How many commands the display list of the scene holds
   */
  readonly commands: number;

  /**
   * @description
   * How many quads the renderer drew
   */
  readonly quads: number;

  /**
   * @description
   * How many draw calls it took
   */
  readonly drawCalls: number;

  /**
   * @description
   * Whether the renderer skipped the same commands as the software paint, for the same reasons
   */
  readonly isSkippingSame: boolean;

  /**
   * @description
   * How many commands were skipped
   */
  readonly skipped: number;

  /**
   * @description
   * How many pixels of the screen were painted at all
   */
  readonly painted: number;

  /**
   * @description
   * How long the renderer took to paint the scene and hand its pixels back, in milliseconds
   */
  readonly rendererTime: number;

  /**
   * @description
   * How long the software paint took, in milliseconds
   */
  readonly softwareTime: number;
}

/**
 * @description
 * A screen of a view the harness draws: a scene, painted by the renderer, and where it sits in the world
 */
export interface IShownScene {

  /**
   * @description
   * The name of the scene the screen is painted with
   */
  readonly scene: TSceneName;

  /**
   * @description
   * The rectangle of the world the screen covers
   */
  readonly rect: IRect;
}

/**
 * @description
 * Where a screen is expected on the canvas when a pixel of it takes a whole number of device pixels
 */
export interface IEnlargement {

  /**
   * @description
   * How many device pixels a pixel of the screen takes
   */
  readonly scale: number;

  /**
   * @description
   * The device pixel its left edge lands on
   */
  readonly left: number;

  /**
   * @description
   * The device pixel its top edge lands on
   */
  readonly top: number;
}

/**
 * @description
 * A view the harness draws on its canvas
 */
export interface IViewCase {

  /**
   * @description
   * The screens, from the one at the bottom to the one on top
   */
  readonly screens: ReadonlyArray<IShownScene>;

  /**
   * @description
   * The camera the world is looked at from
   */
  readonly camera: ICamera;

  /**
   * @description
   * The size of the viewport, in screen pixels
   */
  readonly viewport: ISize;

  /**
   * @description
   * How many device pixels a screen pixel takes: the canvas is given the size of the viewport times this
   */
  readonly ratio: number;

  /**
   * @description
   * The color of the canvas where no screen is
   */
  readonly background: TColor;

  /**
   * @description
   * The checkerboard behind the screens, or null for none
   */
  readonly checkerboard: TNullable<ICheckerboard>;

  /**
   * @description
   * The pixel grid over the screens, or null for none
   */
  readonly grid: TNullable<IPixelGrid>;

  /**
   * @description
   * Where the first screen is expected on the canvas, to hold the canvas to compositeSurface of @satd/raster
   * laying that screen there. Null when the canvas is held to the arithmetic of the shader alone.
   */
  readonly enlargement: TNullable<IEnlargement>;
}

/**
 * @description
 * What drawing a view gives: how the canvas compares with the arithmetic of the shader worked out in doubles
 */
export interface IViewOutcome extends IComparison {

  /**
   * @description
   * How many device pixels wide the canvas is
   */
  readonly width: number;

  /**
   * @description
   * How many device pixels tall the canvas is
   */
  readonly height: number;

  /**
   * @description
   * How many pixels of the canvas are not the background
   */
  readonly drawn: number;

  /**
   * @description
   * How the canvas compares with the first screen enlarged by the software paint, or null when that was not asked for
   */
  readonly enlarged: TNullable<IComparison>;

  /**
   * @description
   * A number that stands for every pixel of the canvas: two canvases with the same one hold the same picture
   */
  readonly digest: number;

  /**
   * @description
   * How long the view took to draw and to finish drawing, in milliseconds
   */
  readonly time: number;
}

/**
 * @description
 * What the page of the harness offers the tests that drive it
 */
export interface IHarness {

  /**
   * @description
   * Paint a scene with the renderer and with the software paint, and compare the two pixel by pixel
   *
   * @param name - The name of the scene
   * @returns How the two compare
   */
  readonly paint: (name: TSceneName) => IPaintOutcome;

  /**
   * @description
   * Draw a view on the canvas, and compare the canvas with what the arithmetic of the shader gives in doubles
   *
   * @param view - The view
   * @returns How the two compare
   */
  readonly view: (view: IViewCase) => IViewOutcome;
}

declare global {
  interface Window {

    /**
     * @description
     * The harness, once the page has made its renderer
     */
    harness: IHarness;
  }
}
