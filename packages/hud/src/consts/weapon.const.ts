/**
 * @description
 * The picture of bare hands, as a sprite names it
 */
export const FIST_ICON = "hud:fist";

/**
 * @description
 * How far the picture of the weapon starts from the right edge of the screen: this many units, and this share of the width of the screen
 */
export const WEAPON_LEFT = { units: 32, share: Math.fround(0.17343046) } as const;

/**
 * @description
 * How far down the picture of the weapon starts, in units
 */
export const WEAPON_TOP = 20;

/**
 * @description
 * How wide and how tall the picture of the weapon is, in units
 */
export const WEAPON_SIZE = { x: 47, y: 58 } as const;

/**
 * @description
 * How far under the top of the picture the ammunition starts, in units
 */
export const AMMUNITION_DROP = 43;
