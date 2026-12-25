import type { TTextureAddress } from "../enums/index.ts";



/**
 * @description
 * What the game's own drawing leaves set on the graphics card when the client starts on the TextDraws.
 * Neither the font code nor the routine that draws a sprite sets these, so a frame is painted with what it starts with.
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
