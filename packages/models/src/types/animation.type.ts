import type { TNullable } from "@eoussama/core";
import type { IVector3 } from "@satd/model";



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

/**
 * @description
 * A key of a track of an animation: where a bone is at one moment
 */
export interface IAnimationKey {

  /**
   * @description
   * The moment of the key, in seconds from the start of the animation
   */
  readonly time: number;

  /**
   * @description
   * The rotation of the bone at that moment, as the file stores it
   */
  readonly rotation: IQuaternion;

  /**
   * @description
   * The position of the bone at that moment, or null for a key that holds a rotation alone
   */
  readonly position: TNullable<IVector3>;
}

/**
 * @description
 * A track of an animation: the keys of one bone, in the order of their moments
 */
export interface IAnimationTrack {

  /**
   * @description
   * The number of the bone the track moves, which is the one the list of the bones of a skin has.
   * It is -1 for a track the file gives no number, which the game matches by the name of the bone.
   */
  readonly boneId: number;

  /**
   * @description
   * The keys of the track
   */
  readonly keys: ReadonlyArray<IAnimationKey>;
}

/**
 * @description
 * An animation of an animation file, as a walk through the file tells it: what it is called and where its tracks are.
 * Its keys are not part of it. A file holds some hundred thousand of them, and a preview needs those of one animation.
 */
export interface IAnimationEntry {

  /**
   * @description
   * The name of the animation, in the letter case the file writes it in.
   * The game finds an animation by it without regard to the case of the letters a to z.
   */
  readonly name: string;

  /**
   * @description
   * How many tracks the animation has
   */
  readonly trackCount: number;

  /**
   * @description
   * Where its first track starts in the file, in bytes
   */
  readonly offset: number;
}
