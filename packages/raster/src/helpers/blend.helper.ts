import { CHANNEL_MAX } from "../consts/index.ts";



/**
 * @description
 * Multiply a channel of a texel by the same channel of a color, which is how the game tints what it draws
 * from a texture: red by red, green by green, blue by blue and alpha by alpha, each as a fraction of the whole.
 * See "Sprites and previews" in docs/rendering/sampling.md.
 *
 * @param texel - The channel of the texel, from 0 to 255
 * @param tint - The same channel of the color, from 0 to 255
 * @returns The tinted channel, from 0 to 255, which is not rounded
 */
export function tintChannel(texel: number, tint: number): number {
  return texel * tint / CHANNEL_MAX;
}

/**
 * @description
 * Round a channel to the whole number a pixel stores, the nearest one. Halfway between two, it goes up.
 *
 * @param value - The channel, from 0 to 255
 * @returns The channel as a whole number
 */
export function roundChannel(value: number): number {
  return Math.floor(value + 0.5);
}

/**
 * @description
 * Blend a channel over what lies behind it by an alpha: the game's blending, which takes the alpha of what is drawn
 * of the new color and the rest of the old one. Nothing is rounded before the end, as on a graphics card
 * that computes in floats, and the result is rounded once as it is stored.
 * See "Blending" under "What the renderer does" in docs/rendering/sampling.md.
 *
 * @param source - The channel of what is drawn, from 0 to 255
 * @param destination - The same channel of the pixel behind it, from 0 to 255
 * @param alpha - The alpha of what is drawn, from 0 for none of it to 255 for all of it
 * @returns The channel the pixel stores, a whole number from 0 to 255
 */
export function blendChannel(source: number, destination: number, alpha: number): number {
  return roundChannel((source * alpha + destination * (CHANNEL_MAX - alpha)) / CHANNEL_MAX);
}
