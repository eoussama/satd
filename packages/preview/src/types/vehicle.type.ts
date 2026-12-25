import type { TNullable } from "@eoussama/core";



/**
 * @description
 * What the game does with the frames of one kind of vehicle when it takes a model of that kind in,
 * as the list of frame names it keeps for the kind says it.
 * See "Parts and their names" in docs/models.md.
 */
export interface IVehicleLayout {

  /**
   * @description
   * The frames of the parts that can be damaged. The game deletes all the frames below such a frame
   * and hangs their atomics on the frame itself, so the matrices of the deleted frames are lost.
   */
  readonly parts: ReadonlyArray<string>;

  /**
   * @description
   * The frames whose atomics the game marks as glass. When such an atomic is held back, it is drawn just after
   * the chassis, whichever way it faces. On a boat it goes to a list a preview never draws.
   */
  readonly glass: ReadonlyArray<string>;

  /**
   * @description
   * The frame of the one wheel the model holds, whose atomic the game copies onto the other wheel frames.
   * It is taken like a part: the frames below it are deleted. Null for a kind without such wheels.
   */
  readonly wheel: TNullable<string>;

  /**
   * @description
   * The other wheel frames, each of which gets a copy of the wheel, in the order the game makes the copies
   */
  readonly wheels: ReadonlyArray<string>;

  /**
   * @description
   * Whether the game places each wheel anew by the size of the wheels and the flags of the handling line,
   * as it does for everything that is built on a car
   */
  readonly placesWheels: boolean;

  /**
   * @description
   * Whether the height of a wheel and the growth of the collision sphere follow the suspension of a car.
   * A monster truck and a trailer have rules of their own for both, which are not followed.
   */
  readonly hasCarSuspension: boolean;

  /**
   * @description
   * A frame whose atomic the game copies onto another frame, as the frame to copy from and the one to copy to,
   * or null for a kind without one. A train has the one of its two bogies.
   */
  readonly copy: TNullable<readonly [string, string]>;
}
