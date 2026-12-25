/**
 * @description
 * A rotation as four numbers, which is how an animation of the game keeps the turn of a bone
 */
export interface IQuaternion {

  /**
   * @description
   * The first of the three numbers that go with the axis of the turn
   */
  readonly x: number;

  /**
   * @description
   * The second of them
   */
  readonly y: number;

  /**
   * @description
   * The third of them
   */
  readonly z: number;

  /**
   * @description
   * The number that goes with the angle of the turn. It is 1, with the other three at 0, for no turn at all.
   */
  readonly w: number;
}
