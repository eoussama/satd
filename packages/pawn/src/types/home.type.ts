import type { TNullable } from "@eoussama/core";

import type { IPawnRange } from "./issue.type.ts";



/**
 * @description
 * One index of a handle: what stands between a pair of its square brackets
 */
export interface IPawnHandleIndex extends IPawnRange {

  /**
   * @description
   * The index without its spaces, which is how two ways of spacing one index are told to be one
   */
  readonly text: string;
}

/**
 * @description
 * A handle taken apart, such as hud[playerid][3]
 */
export interface IPawnHandleParts {

  /**
   * @description
   * The name of the variable
   */
  readonly variable: string;

  /**
   * @description
   * Its indexes in order, each with where it stands in the handle, none for a plain variable
   */
  readonly indexes: ReadonlyArray<IPawnHandleIndex>;
}

/**
 * @description
 * The places of the array a TextDraw is kept in, which its script gives by number.
 * The number is the last index of the handle that is not the player: the 3 of hud[playerid][3].
 */
export interface IPawnArray {

  /**
   * @description
   * The place the TextDraw has, counted from 0
   */
  readonly place: number;

  /**
   * @description
   * How many places the script declares the array with
   */
  readonly size: number;

  /**
   * @description
   * The places the script names for something else than the TextDraws that were read of it, from the lowest to the highest.
   * Whatever it does with them, none of them is free.
   */
  readonly taken: ReadonlyArray<number>;
}

/**
 * @description
 * What a script keeps a TextDraw in: all an export needs to write the TextDraw back under the name the script has for it.
 * It stands by itself, without the code it was read from, so that it can be kept with the TextDraw.
 */
export interface IPawnHome {

  /**
   * @description
   * The handle as the script has it where it creates the TextDraw, such as cardTD[playerid][0]
   */
  readonly handle: string;

  /**
   * @description
   * The player the script creates the TextDraw for, as it is written there, or null for a global TextDraw
   */
  readonly player: TNullable<string>;

  /**
   * @description
   * The player the script sets the TextDraw for, where that is written another way than the one it creates it for,
   * as in a script that creates for 0 and sets for playerid. It is null otherwise.
   */
  readonly setter: TNullable<string>;

  /**
   * @description
   * Which indexes of the handle are the player, counted from 0. In a script that creates for 0 the first index of td[playerid][0] is, and not the second.
   */
  readonly players: ReadonlyArray<number>;

  /**
   * @description
   * How the script declares the variable where it creates the TextDraw, such as new PlayerText:cardTD[MAX_PLAYERS][12], as a statement
   * of its own whatever stood beside it, or null if the code that was read does not declare it. What a variable that lasts
   * is given there is part of it, such as = {PlayerText:INVALID_TEXT_DRAW, ...}, on as many lines as the script has it, each ending with a line feed.
   */
  readonly declaration: TNullable<string>;

  /**
   * @description
   * Which of the TextDraws the script keeps under this handle it is, counted from 0.
   * It is 0 but for a variable the script creates more than one TextDraw in.
   */
  readonly turn: number;

  /**
   * @description
   * Whether the TextDraw is a copy of the one the script keeps there. It is kept beside it, and in its place only once
   * the other is gone. An import reads none: it is for whoever copies a TextDraw to say.
   */
  readonly isCopy: boolean;

  /**
   * @description
   * The places of the array, or null when it is no array of TextDraws by number, or when the code does not tell which of them are free
   */
  readonly array: TNullable<IPawnArray>;
}

/**
 * @description
 * What the calls of a TextDraw tell of what it is kept in, before the code is asked how that is declared and what else it holds
 */
export interface IPawnKept extends Pick<IPawnHome, "handle" | "player" | "players" | "setter" | "turn"> {

  /**
   * @description
   * Where the handle stands in the code, which tells of several variables of one name the one it is kept in
   */
  readonly start: number;
}
