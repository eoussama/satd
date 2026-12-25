import type { TNullable } from "@eoussama/core";



/**
 * @description
 * What a screen is painted into on the graphics card
 */
export interface IScreenTarget {

  /**
   * @description
   * The framebuffer the graphics card draws to
   */
  readonly framebuffer: WebGLFramebuffer;

  /**
   * @description
   * The texture behind it, which holds the pixels of the screen
   */
  readonly texture: WebGLTexture;
}

/**
 * @description
 * A game screen the renderer paints: the pixels a player sees at one resolution, kept on the graphics card.
 * It holds what a surface of @satd/raster holds, with its colors multiplied by its alpha.
 * It belongs to the renderer that made it.
 */
export interface IScreen {

  /**
   * @description
   * How many pixels wide it is
   */
  width: number;

  /**
   * @description
   * How many pixels tall it is
   */
  height: number;

  /**
   * @description
   * What it is painted into. It is null once the screen is disposed of, and while the context is lost.
   */
  target: TNullable<IScreenTarget>;
}
