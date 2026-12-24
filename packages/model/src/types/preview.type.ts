import type { IVector3 } from "./vector.type.ts";



/**
 * @description
 * What a model preview shows.
 * The game receives it whatever the font is, and uses it for the model preview font only.
 */
export interface IPreview {

  /**
   * @description
   * The id of the model to show: a skin, a vehicle or an object
   */
  readonly model: number;

  /**
   * @description
   * How the model is turned, in degrees around each axis
   */
  readonly rotation: IVector3;

  /**
   * @description
   * How far the camera stands from the model.
   * 1 is the game's own distance, less is closer and more is further.
   */
  readonly zoom: number;

  /**
   * @description
   * The two colors of a vehicle, as ids of the game's vehicle colors.
   * The game paints the vehicle with them only when neither is -1.
   */
  readonly vehicleColors: readonly [number, number];
}
