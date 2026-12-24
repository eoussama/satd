import type { TNullable } from "@eoussama/core";
import type { TScope } from "@satd/model";

import type { TPawnArgument, TPawnCall, TPawnProperty, TPawnType } from "../enums/index.ts";



/**
 * @description
 * One parameter of a TextDraw function, after the player and the handle
 */
export interface IPawnParameter {

  /**
   * @description
   * The value of the TextDraw the parameter gives
   */
  readonly argument: TPawnArgument;

  /**
   * @description
   * What the parameter takes
   */
  readonly type: TPawnType;

  /**
   * @description
   * What the includes of SA-MP and of open.mp call the parameter, which a script can pass it by
   */
  readonly names: ReadonlyArray<string>;

  /**
   * @description
   * The value the includes give the parameter when a call leaves it out, or null if a call has to pass it
   */
  readonly fallback: TNullable<number>;
}

/**
 * @description
 * One of the TextDraw functions, under one of its names
 */
export interface IPawnNative {

  /**
   * @description
   * What a call to the function does
   */
  readonly call: TPawnCall;

  /**
   * @description
   * Whether the function is for global TextDraws or for per-player ones
   */
  readonly scope: TScope;

  /**
   * @description
   * The property the function sets, or null if it is not a setter
   */
  readonly property: TNullable<TPawnProperty>;

  /**
   * @description
   * Which argument is the handle of the TextDraw, counted from 0, or null for a function that creates one
   */
  readonly handle: TNullable<number>;

  /**
   * @description
   * Which argument is the first of the parameters, counted from 0
   */
  readonly first: number;

  /**
   * @description
   * The parameters of the function, in order
   */
  readonly parameters: ReadonlyArray<IPawnParameter>;

  /**
   * @description
   * How many arguments follow the parameters that say nothing of the TextDraw.
   * The natives of the streamer plugin take a file name and a line number there.
   */
  readonly extras: number;
}
