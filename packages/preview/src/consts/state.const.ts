import type { IVector3 } from "@satd/model";

import type { IGameState, ILightColor } from "../types/index.ts";



/**
 * @description
 * The one light the client adds to the game's world for the time of the draw: an ambient light, white.
 * See "Light and render state" in docs/rendering/previews.md.
 */
export const CLIENT_LIGHT: ILightColor = { red: 1, green: 1, blue: 1 };

/**
 * @description
 * The threshold of the alpha test for an object, which the client sets
 */
export const OBJECT_ALPHA_REFERENCE = 0;

/**
 * @description
 * The threshold of the alpha test for a vehicle and for a skin, which the game sets while it draws a skin, a car or a bike.
 * It sets none for a helicopter, a plane, a boat and a train, nor for what any vehicle holds back, its glass.
 * Those are drawn with the threshold that was left, 0 or 2, and this one stands for it: the difference is a pixel
 * with an alpha of 1 or 2 out of 255.
 * See "Alpha" in docs/models.md.
 */
export const ENTITY_ALPHA_REFERENCE = 1;

/**
 * @description
 * The direction to the game's sun, as the light it gives comes from: the south-west, halfway up the sky.
 * The game works it out once as it starts, and neither its clock nor its weather moves it. What moves is the sun one sees.
 * See "How lit a place is" in docs/models.md.
 */
export const SUN_DIRECTION: IVector3 = { x: -0.5, y: -0.5, z: Math.SQRT1_2 };

/**
 * @description
 * How much the game's sun gives of red, of green and of blue at its full strength, before the light of the place.
 * The game does not use the color its file has for the sun.
 */
export const SUN_LEVEL = 255 / 256;

/**
 * @description
 * How much of its two lights the game gives a skin and a vehicle in a place with no light at all
 */
export const LEAST_LIGHT = 0.05;

/**
 * @description
 * How lit the ground is under a vehicle that has not stood on any yet, by day: 8 steps of 15, of which half counts
 */
export const DAY_GROUND_LIGHT = 8 / 15 / 2;

/**
 * @description
 * The same by night: 4 steps of 15
 */
export const NIGHT_GROUND_LIGHT = 4 / 15 / 2;

/**
 * @description
 * How lit the ground is taken to be under a boat, by day and by night
 */
export const BOAT_GROUND_LIGHT = 0.5;

/**
 * @description
 * How lit the ground is taken to be under a skin that has not stood on any yet
 */
export const SKIN_GROUND_LIGHT = 1;

/**
 * @description
 * The state of the game a preview is drawn in when none is given: about what the game has at midday in clear weather.
 * The exact numbers are in the game's data/timecyc.dat, which is not a part of this project, for every hour and weather.
 * The sun is off, as it is where the game reads no strength for it.
 * See "Light" in docs/models.md.
 */
export const DEFAULT_GAME_STATE: IGameState = {
  ambient: { red: 0.05, green: 0.05, blue: 0.05 },
  entityAmbient: { red: 0.75, green: 0.75, blue: 0.75 },
  sun: 0,
  night: 0,
};
