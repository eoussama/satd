/**
 * @description
 * How a texture is read past its own edge, numbered as RenderWare numbers the two the game sets while it draws in 2D.
 * Neither the font code nor the routine that draws a sprite sets it: whatever the game set last is in force.
 * See "The edge of a texture" in docs/rendering/sampling.md.
 */
export const ETextureAddress = {
  /**
   * @description
   * The read goes around to the other side of the texture.
   * The game sets it before it draws the 3D scene, and it may still be in force on a frame with no HUD.
   */
  WRAP: 1,

  /**
   * @description
   * The read is held at the edge: past it, the texel at the edge is read again.
   * The game's HUD pass sets it at its start, so it is in force on a frame that shows the HUD.
   */
  CLAMP: 3,
} as const;

export type TTextureAddress = (typeof ETextureAddress)[keyof typeof ETextureAddress];
