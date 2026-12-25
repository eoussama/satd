import type { TTextureAddress } from "../enums/index.ts";



/**
 * @description
 * What the game's own drawing leaves set on the graphics card when the client starts on the TextDraws.
 * Neither the font code nor the routine that draws a sprite sets these, so a frame is painted with what it starts with.
 * Two more things are left set the same way, and are taken as the game's HUD pass sets them: the reference
 * of the alpha test, which is 0, and the linear filter for the picture of a button. On a frame with no HUD pass
 * the reference may be the 2 the game sets before it draws the 3D scene. What has an alpha of 2 or less
 * would then be left out, which is not followed.
 * See "Blending of a sprite that follows a box" and "The edge of a texture" in docs/rendering/sampling.md.
 */
export interface IFrameState {

  /**
   * @description
   * Whether the game blends by the alpha of a color when the TextDraws start.
   * It does if its own 2D pass printed any text, which it does while the HUD is shown.
   * A box switches it off and text that reaches the screen switches it back on, so it only matters to the sprites
   * that are drawn before the first of either.
   */
  readonly blending: boolean;

  /**
   * @description
   * How a texture is read past its own edge
   */
  readonly address: TTextureAddress;
}
