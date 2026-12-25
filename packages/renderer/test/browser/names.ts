/**
 * @description
 * The scenes the harness paints, by name. The tests that run in the browser paint each of them with the renderer
 * and with the software paint, and hold the two to each other.
 * The scenes of the first group paint flat colors, and one opaque picture a texel at a time,
 * where the arithmetic of a graphics card is exact.
 */
export const EXACT_SCENES = [
  "edges",
  "boxes",
  "box-alphas",
  "plain-buttons",
  "nearest-edges",
  "thin-lines",
] as const;

/**
 * @description
 * The scenes that read textures, where a graphics card computes in floats of 32 bits and the software paint in doubles
 */
export const TEXTURED_SCENES = [
  "magnified",
  "magnified-around",
  "squeezed",
  "fractions",
  "tints",
  "glyph-kinds",
  "short-glyphs",
  "sprite-blending",
  "faded-text",
  "faded-again",
  "slotless-text",
  "far-parts",
  "previews-and-buttons",
  "skips",
  "long-batch",
  "texture-switches",
  "overlap",
  "random-1",
  "random-2",
  "random-3",
  "random-4",
  "random-5",
  "random-6",
  "text-640x448",
  "text-1920x1080",
  "many-quads",
] as const;

/**
 * @description
 * The scenes that are made to land on halves: a texture stretched a whole number of times, so that many pixels
 * come out exactly halfway between two levels. The software paint rounds those up. What a graphics card does
 * with them is its own business, and it differs from one pixel to the next.
 */
export const HALFWAY_SCENES = [
  "halves",
] as const;

/**
 * @description
 * The name of a scene the harness paints
 */
export type TSceneName = (typeof EXACT_SCENES)[number] | (typeof TEXTURED_SCENES)[number] | (typeof HALFWAY_SCENES)[number];
