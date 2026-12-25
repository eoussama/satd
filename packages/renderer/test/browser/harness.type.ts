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
   * Every channel of every pixel of the canvas added up: how much light the picture gives off in all
   */
  readonly light: number;

  /**
   * @description
   * How long the view took to draw and to finish drawing, in milliseconds
   */
  readonly time: number;
}

/**
 * @description
 * How long showing a screen takes at one zoom
 */
export interface IViewTime {

  /**
   * @description
   * The zoom of the camera
   */
  readonly zoom: number;

  /**
   * @description
   * How long the view took to draw and to finish drawing, in milliseconds: the middle one of several
   */
  readonly time: number;
}

/**
 * @description
 * How long the renderer takes to paint a screen of 1920 by 1080 from a long display list, and to show it.
 * Each time is the middle one of several, in milliseconds.
 */
export interface IMeasurement {

  /**
   * @description
   * How many commands the display list holds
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
   * How long writing the list into the buffers of a frame takes, which is the part a graphics card has no hand in
   */
  readonly encodeTime: number;

  /**
   * @description
   * How long painting the whole screen takes until the graphics card has every command it needs
   */
  readonly paintTime: number;

  /**
   * @description
   * How long painting the whole screen takes until the graphics card has drawn all of it
   */
  readonly finishTime: number;

  /**
   * @description
   * How long painting the screen again takes once one command of the list is another, until the graphics card has every command it needs
   */
  readonly changeTime: number;

  /**
   * @description
   * How long that takes until the graphics card has drawn all of it
   */
  readonly changeFinishTime: number;

  /**
   * @description
   * How long the software paint takes for the same list, painted once
   */
  readonly softwareTime: number;

  /**
   * @description
   * How long showing the painted screen takes, at a few zooms
   */
  readonly views: ReadonlyArray<IViewTime>;
}

/**
 * @description
 * What came of a screen that was painted step by step while its document was edited
 */
export interface IChangeOutcome {

  /**
   * @description
   * How many times it was painted
   */
  readonly steps: number;

  /**
   * @description
   * How many pixels were held to those of a screen that was painted afresh, all steps together
   */
  readonly pixels: number;

  /**
   * @description
   * How many quads the lists took, all steps together
   */
  readonly quads: number;

  /**
   * @description
   * What differed at each step from the screen that was painted afresh, which is nothing at all when all is well
   */
  readonly places: ReadonlyArray<string>;

  /**
   * @description
   * How the last picture compares with the software paint
   */
  readonly software: IComparison;
}

/**
 * @description
 * What the renderer answers while its context is lost and once the context is back, in the order it was asked
 */
export interface ILossOutcome {

  /**
   * @description
   * The code of the error the paint came back with that the context was taken away in the middle of
   */
  readonly midway: string;

  /**
   * @description
   * The code of the error each thing it was asked while the context was lost came back with:
   * to paint a screen, to read it, to upload a texture, to create a screen and to draw a view
   */
  readonly whileLost: ReadonlyArray<string>;

  /**
   * @description
   * The code of the error painting came back with once the browser had brought the context back,
   * before the renderer was restored
   */
  readonly beforeRestore: string;

  /**
   * @description
   * What restoring the renderer came back with: nothing, or what went wrong
   */
  readonly restored: string;

  /**
   * @description
   * How many commands of the scene were skipped when it was painted right after the renderer was restored,
   * before any texture was uploaded again
   */
  readonly skippedWithoutTextures: number;

  /**
   * @description
   * How many pixels of the screen held anything right after the renderer was restored, before it was painted again
   */
  readonly keptPixels: number;

  /**
   * @description
   * How the screen compares with what it held before the context was lost, once its textures were uploaded again
   * and it was painted again
   */
  readonly afterwards: IComparison;

  /**
   * @description
   * How the canvas compares with what it showed before the context was lost, once the view was drawn again
   */
  readonly shownAfterwards: IComparison;
}

/**
 * @description
 * What a screen holds as it is given other resolutions
 */
export interface IResizeOutcome {

  /**
   * @description
   * How many pixels of a painted screen hold anything right after it is given a larger size, which is none
   */
  readonly keptPixels: number;

  /**
   * @description
   * The size of what is read back from the screen at its larger size: its width, then its height
   */
  readonly size: readonly [number, number];

  /**
   * @description
   * How the screen compares with the software paint once it is painted at its larger size
   */
  readonly afterwards: IComparison;

  /**
   * @description
   * How many channels of the screen changed when it was given the size it had already, which is none
   */
  readonly changedBySameSize: number;
}

/**
 * @description
 * What the renderer answers at the limits of its context, and once it is disposed of
 */
export interface ILimitOutcome {

  /**
   * @description
   * The longest side of a texture the context holds
   */
  readonly textureSize: number;

  /**
   * @description
   * The widest screen the context draws to
   */
  readonly screenWidth: number;

  /**
   * @description
   * The code of the error uploading a texture one texel wider than the context holds came back with
   */
  readonly wideTexture: string;

  /**
   * @description
   * The code of the error creating a screen one pixel wider than the context draws to came back with
   */
  readonly wideScreen: string;

  /**
   * @description
   * What creating, painting and reading a screen as wide as the context draws to came back with:
   * nothing, or what went wrong
   */
  readonly widestScreen: string;

  /**
   * @description
   * The width of the drawing buffer the browser gave a canvas that was asked to be wider than the context draws to,
   * and what drawing a view on it came back with: nothing, or what went wrong
   */
  readonly wideCanvas: readonly [number, string];

  /**
   * @description
   * The code of the error each thing the renderer was asked once it was disposed of came back with:
   * to paint a screen, to upload a texture, to create a screen, to draw a view and to be restored
   */
  readonly onceDisposed: ReadonlyArray<string>;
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

  /**
   * @description
   * Time the renderer on a screen of 1920 by 1080 with a display list of a length
   *
   * @param commands - How many commands the list holds
   * @returns How long each part takes
   */
  readonly measure: (commands: number) => IMeasurement;

  /**
   * @description
   * Paint a screen step by step while its document is edited at random, and hold it to one that is painted afresh after every step
   *
   * @param seed - What the document and its edits are picked from
   * @param count - How many TextDraws the document starts with
   * @param steps - How many times it is edited
   * @returns What came of it
   */
  readonly change: (seed: number, count: number, steps: number) => Promise<IChangeOutcome>;

  /**
   * @description
   * Take the context of the renderer away and bring it back, and see what the renderer answers on the way
   *
   * @returns What it answered, and how what it draws afterwards compares with what it drew before
   */
  readonly lose: () => Promise<ILossOutcome>;

  /**
   * @description
   * Paint a screen, give it a larger size, and paint it again at that size
   *
   * @returns What the screen held on the way
   */
  readonly resize: () => IResizeOutcome;

  /**
   * @description
   * Ask the renderer for more than its context can do, then dispose of it. Nothing can be drawn on the page after that.
   *
   * @returns What it answered
   */
  readonly exhaust: () => ILimitOutcome;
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
