/**
 * @description
 * The number that stands for no color of a vehicle, which is what a preview starts with
 */
export const NO_VEHICLE_COLOR = -1;

/**
 * @description
 * How many colors stand in a row of the palette of vehicle colors, which makes it sixteen rows for the 256 there are
 */
export const PALETTE_COLUMNS = 16;

/**
 * @description
 * How far the palette of vehicle colors opens to the left of the swatch it is opened with, in CSS pixels, and how near
 * it comes where the window has no room for that. The first is past the panel the swatch is in, whose small view shows
 * the model being painted.
 */
export const PALETTE_OFFSETS = { beside: 116, near: 12 } as const;

/**
 * @description
 * What having no color means for a vehicle, said wherever it can be chosen
 */
export const NO_COLOR_HINT = "The game paints a vehicle only when both colors are set. Without them it gives the vehicle a pair of its own, which can be another each time.";
