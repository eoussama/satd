import type { TNullable } from "@eoussama/core";

import type { IPawnIssue } from "./issue.type.ts";



/**
 * @description
 * What a TextDraw is kept in, in code that is written under the names of a script
 */
export interface IPawnPlacement {

  /**
   * @description
   * The id of the TextDraw
   */
  readonly textdrawId: string;

  /**
   * @description
   * The name of its variable
   */
  readonly variable: string;

  /**
   * @description
   * The handle where the TextDraw is created, such as cardTD[playerid][0]
   */
  readonly handle: string;

  /**
   * @description
   * The player it is created for, or null for a global TextDraw
   */
  readonly player: TNullable<string>;

  /**
   * @description
   * The player it is set for, where the script has another there, or null otherwise
   */
  readonly setter: TNullable<string>;

  /**
   * @description
   * Which indexes of the handle are the player, counted from 0
   */
  readonly players: ReadonlyArray<number>;

  /**
   * @description
   * How its variable is declared, which is the same for every TextDraw of one variable, or null when that cannot be told
   */
  readonly declaration: TNullable<string>;
}

/**
 * @description
 * What the TextDraws of a design are kept in, in code that is written under the names of a script
 */
export interface IPawnPlacements {

  /**
   * @description
   * What each TextDraw is kept in, by its id
   */
  readonly placements: ReadonlyMap<string, IPawnPlacement>;

  /**
   * @description
   * What is told of the ones that are not kept as a script keeps them, or that the script keeps with another, each with its TextDraw
   */
  readonly issues: ReadonlyArray<IPawnIssue>;

  /**
   * @description
   * The variables the code that was read does not declare, in the order of the design
   */
  readonly undeclared: ReadonlyArray<string>;
}
