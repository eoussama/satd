/**
 * @description
 * The highest number a skin can have: the client takes a number from 0 to this for a skin
 * when the definition files declare it as one.
 * See "Which models" in docs/rendering/previews.md.
 */
export const MAX_SKIN_MODEL = 30000;

/**
 * @description
 * The first number the client takes for a vehicle
 */
export const FIRST_VEHICLE_MODEL = 400;

/**
 * @description
 * The last number the client takes for a vehicle
 */
export const LAST_VEHICLE_MODEL = 611;

/**
 * @description
 * The first number of the weapons, which the client draws as objects
 */
export const FIRST_WEAPON_MODEL = 321;

/**
 * @description
 * The last number of the weapons
 */
export const LAST_WEAPON_MODEL = 373;

/**
 * @description
 * The first number above the vehicles that the client takes for an object.
 * No number from 612 to 614 is ever drawn.
 */
export const FIRST_OBJECT_MODEL = 615;

/**
 * @description
 * The model the client shows in the place of an object it cannot show: a number with no definition,
 * a custom object that has not arrived, and the four objects it never previews.
 * It is the first of the client's own objects.
 * See "The placeholder" in docs/models.md.
 */
export const PLACEHOLDER_MODEL = 18631;

/**
 * @description
 * The four objects the client always shows the placeholder for
 */
export const REPLACED_OBJECT_MODELS: ReadonlySet<number> = new Set([1373, 3118, 3552, 3553]);

/**
 * @description
 * The two vehicles the client shows another one for: the carriages of the two trains, each shown as its engine
 */
export const REPLACED_VEHICLE_MODELS: ReadonlyMap<number, number> = new Map([[569, 537], [570, 538]]);

/**
 * @description
 * The name of the texture dictionary every vehicle shares, which the game fills from models/generic/vehicle.txd
 * and looks in before the vehicle's own.
 * See "The textures of a model" in docs/models.md.
 */
export const VEHICLE_DICTIONARY = "vehicle";
