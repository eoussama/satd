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
