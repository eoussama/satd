import type { TColor } from "@satd/model";



/**
 * @description
 * The color of the bar of the health
 */
export const HEALTH_COLOR: TColor = 0xB4191DFF;

/**
 * @description
 * The color of the bar of the armour
 */
export const ARMOUR_COLOR: TColor = 0xE1E1E1FF;

/**
 * @description
 * The color of the edges of a bar
 */
export const BAR_EDGE_COLOR: TColor = 0x000000FF;

/**
 * @description
 * How thick the edges of a bar are, in units. They lie inside the bar.
 */
export const BAR_EDGE = 2;

/**
 * @description
 * How high a bar is, in units, before the game cuts it to whole pixels
 */
export const BAR_HEIGHT = 9;

/**
 * @description
 * The most health a player has in SA-MP
 */
export const MAX_HEALTH = 100;

/**
 * @description
 * How long the bar of the health is at the most, in units, and the maximum of health it is that long at
 */
export const HEALTH_BAR = { length: 109, health: 176 } as const;

/**
 * @description
 * Where the bar of the longest health starts, in units from the right edge of the screen
 */
export const HEALTH_LEFT = 141;

/**
 * @description
 * Where the bar of the armour starts, in units from the right edge of the screen, and how long it is
 */
export const ARMOUR_BAR = { left: 94, length: 62 } as const;

/**
 * @description
 * The top of a part of the HUD in units, and how much the game takes off it for a player whose health is 100 at the most,
 * as it is in SA-MP
 */
export const HUD_TOPS = {
  health: { at: 77, raise: 10 },
  armour: { at: 48, raise: 3 },
  money: { at: 89, raise: 12 },
  stars: { at: 114, raise: 12 },
} as const;

/**
 * @description
 * How much armour a player has to have more than for the bar of it to show
 */
export const MIN_ARMOUR = 1;
