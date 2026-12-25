import type { TNullable } from "@eoussama/core";

import type { TSuspension } from "../enums/index.ts";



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
   * The flags of the frames the game knows more of than the name, by the name of the frame: a sum of EPartFlag.
   * They hold for the atomics that hang on the frame itself once the game has built the vehicle.
   */
  readonly flags: Readonly<Record<string, number>>;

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
   * The wheel frames the game places anew each time it draws the vehicle, by the size of the wheels, the suspension
   * and the flags of the handling line. Everything that is built on a car places its wheels so, and a helicopter
   * and a plane the four at their corners alone. Any other wheel frame stays as the file has it.
   */
  readonly placed: ReadonlyArray<string>;

  /**
   * @description
   * How the game sets the kind on its wheels, which says how it grows the collision sphere of the model
   * and how high it puts the wheels it places
   */
  readonly suspension: TSuspension;

  /**
   * @description
   * A frame whose atomic the game copies onto another frame, as the frame to copy from and the one to copy to,
   * or null for a kind without one. A train has the one of its two bogies.
   */
  readonly copy: TNullable<readonly [string, string]>;
}
