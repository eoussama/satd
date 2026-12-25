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
 * The state of the game a preview is drawn in when none is given: the client's light alone.
 * The game's own two lights follow its clock and its weather, through numbers of its data/timecyc.dat that were not
 * worked out, so they are left off here. A skin and an object come out as bright as their textures all the same.
 * A stock vehicle, whose materials give half of the ambient light back or less, comes out at half its paint
 * and without shading, which is the least the game shows of it.
 * See "Light" in docs/models.md.
 */
export const DEFAULT_GAME_STATE: IGameState = {
  ambient: { red: 0, green: 0, blue: 0 },
  sun: null,
};
