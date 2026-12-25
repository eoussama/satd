import type { TAxis } from "../enums/index.ts";



/**
 * @description
 * A part of a vehicle whose own turn the game puts another in the place of before it draws the vehicle.
 * The part keeps its place.
 */
export interface ITurnedPart {

  /**
   * @description
   * The key of the name of the frame of the part
   */
  readonly name: string;

  /**
   * @description
   * The axis the part is turned about
   */
  readonly axis: TAxis;

  /**
   * @description
   * The angle of the turn, in degrees
   */
  readonly degrees: number;
}

/**
 * @description
 * A part of a vehicle that reaches to an axle, which the game turns about x to point to where the wheels are
 */
export interface IAxlePart {

  /**
   * @description
   * The key of the name of the frame of the part
   */
  readonly name: string;

  /**
   * @description
   * Whether it reaches forward to the front axle, or back to the rear one
   */
  readonly isFront: boolean;
}

/**
 * @description
 * An arm that holds one wheel of a vehicle, which the game bends up or down to where the wheel is
 */
export interface IWheelArm {

  /**
   * @description
   * The key of the name of the frame of the arm
   */
  readonly name: string;

  /**
   * @description
   * The key of the name of the frame of the wheel it holds
   */
  readonly wheel: string;

  /**
   * @description
   * The axis the arm runs along
   */
  readonly axis: TAxis;
}
