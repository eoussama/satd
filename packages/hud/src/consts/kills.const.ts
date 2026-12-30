/**
 * @description
 * How many rows the list of kills has
 */
export const KILL_ROWS = 5;

/**
 * @description
 * Where the list of kills starts across the screen and down it, as a share of its width and of its height
 */
export const KILLS_PLACE = { x: 0.75, y: 0.30000001192092896 } as const;

/**
 * @description
 * The text whose width is the room each name has: the longest name the client reckons with
 */
export const LONGEST_NAME = "LONGESTNICKNICK_NICKNICK";

/**
 * @description
 * How far the picture of the weapon starts after the name of who killed, and above the top of the row, in pixels
 */
export const KILL_ICON_OFFSET = { x: 3, y: 5 } as const;

/**
 * @description
 * How many pixels lie between the picture of a weapon and the one in the next row
 */
export const KILL_ROW_GAP = 5;

/**
 * @description
 * How large the picture of the weapon is and where in it the black square lies, in pixels, by how many pixels the letters of the names have to the em
 */
export const KILL_ICONS = {
  10: { width: 32, height: 24, square: { left: 4, top: 1, right: 26, bottom: 25 } },
  11: { width: 35, height: 27, square: { left: 5, top: 2, right: 27, bottom: 26 } },
} as const;
