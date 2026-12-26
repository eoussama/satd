import type { TColor } from "@satd/model";



/**
 * @description
 * The color what a player points at takes in a project that says none, as the model writes a color: 0xRRGGBBAA.
 * The server has none by itself: a script gives one each time it starts the selection. It is a warm yellow, which stands out
 * from white letters and from most boxes.
 */
export const DEFAULT_HOVER_COLOR: TColor = 0xFFD166FF;
