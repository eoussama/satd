import type { TNullable } from "@eoussama/core";

import type { TGameProblemCode } from "../enums/index.ts";



/**
 * @description
 * One thing wrong with what a game folder holds.
 * It costs what the file feeds and nothing else: the rest of the game is read all the same.
 */
export interface IGameProblem {

  /**
   * @description
   * What is wrong, for code to tell one problem from another
   */
  readonly code: TGameProblemCode;

  /**
   * @description
   * The file the problem is with, by its place in the game's folder as the game writes it,
   * or null when the problem is with no one file
   */
  readonly path: TNullable<string>;

  /**
   * @description
   * What is wrong, in words to show a user
   */
  readonly message: string;
}
