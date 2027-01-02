import type { TNullable } from "@eoussama/core";



/**
 * @description
 * The names of the functions a gamemode calls for a screen, and of the variable they share
 */
export interface IGamemodeNames {

  /**
   * @description
   * The one that shows it to a player
   */
  readonly show: string;

  /**
   * @description
   * The one that hides it from a player
   */
  readonly hide: string;

  /**
   * @description
   * The one that is asked which of the TextDraws that are the same for everybody a player clicked
   */
  readonly click: string;

  /**
   * @description
   * The one that is asked which of their own TextDraws a player clicked
   */
  readonly clickPlayer: string;

  /**
   * @description
   * The variable that has when the TextDraws were made
   */
  readonly made: string;
}

/**
 * @description
 * A TextDraw of a screen that can be clicked
 */
export interface IGamemodeClick {

  /**
   * @description
   * What the code calls it by
   */
  readonly handle: string;

  /**
   * @description
   * What it is called in the editor, as a comment can have it
   */
  readonly title: string;

  /**
   * @description
   * Whether each player has one of their own
   */
  readonly isOwned: boolean;
}

/**
 * @description
 * What a screen is made of, as far as the functions a gamemode calls for it go by it
 */
export interface IGamemodeScreen {

  /**
   * @description
   * The names of the functions. Whether a player sees the screen is kept under the one that shows it.
   */
  readonly names: IGamemodeNames;

  /**
   * @description
   * What the functions call the player they are given
   */
  readonly player: string;

  /**
   * @description
   * The functions that create, show and hide the TextDraws that are the same for everybody, or null without any
   */
  readonly global: TNullable<{ readonly create: string; readonly show: string; readonly hide: string }>;

  /**
   * @description
   * The functions that create and show the TextDraws each player has of their own, and what each is called by, or null without any
   */
  readonly owner: TNullable<{ readonly create: string; readonly show: string; readonly handles: ReadonlyArray<string> }>;

  /**
   * @description
   * The TextDraws that can be clicked
   */
  readonly clicks: ReadonlyArray<IGamemodeClick>;

  /**
   * @description
   * The color what is pointed at takes, as the code writes it, or null where nothing can be clicked
   */
  readonly hoverColor: TNullable<string>;

  /**
   * @description
   * What a line inside a function starts with
   */
  readonly indent: string;
}

/**
 * @description
 * A function a gamemode calls for a screen
 */
export interface IGamemodeFunction {

  /**
   * @description
   * Its name
   */
  readonly name: string;

  /**
   * @description
   * Its parameters, as they stand between its parentheses
   */
  readonly parameters: string;

  /**
   * @description
   * What stands over it, which says what it is for
   */
  readonly comment: string;

  /**
   * @description
   * The lines between its braces, without what they start with
   */
  readonly body: ReadonlyArray<string>;
}
