/**
 * @description
 * How far apart two numbers of a TextDraw can be that are the same to whoever set them, in canvas units:
 * what is left of a sum of 32-bit floats is less than this, and what a pointer or a key does is more
 */
export const PLACE_NOISE = 0.001;

/**
 * @description
 * How many decimals a place that was worked out is held with. What is beyond them is the noise floats leave.
 */
export const PLACE_DECIMALS = 4;
