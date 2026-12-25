/**
 * @description
 * How large the things can be that a context draws from and draws to.
 * They differ from one graphics card to the next, and a context is asked for them once, when the renderer is created.
 */
export interface ILimits {

  /**
   * @description
   * The longest side a texture can have, in texels
   */
  readonly textureSize: number;

  /**
   * @description
   * The widest a screen can be, in pixels
   */
  readonly screenWidth: number;

  /**
   * @description
   * The tallest a screen can be, in pixels
   */
  readonly screenHeight: number;
}
