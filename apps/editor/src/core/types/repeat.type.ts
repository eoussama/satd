import type { IVector2, TScope } from "@satd/model";
import type { IPoint } from "@satd/viewport";



/**
 * @description
 * What a grid is made with: how many times something is there, across and down, and how far apart
 */
export interface IGrid {

  /**
   * @description
   * How many stand beside one another, the one that is repeated among them
   */
  readonly columns: number;

  /**
   * @description
   * How many stand under one another, the one that is repeated among them
   */
  readonly rows: number;

  /**
   * @description
   * What is left free between two that are beside one another, and between two that are under one another, in canvas units.
   * Below zero they lie over one another in part.
   */
  readonly gap: IVector2;
}

/**
 * @description
 * What a grid is made of: what was selected and showed as it was opened
 */
export interface IRepeated {

  /**
   * @description
   * The ids of the TextDraws that are repeated
   */
  readonly ids: ReadonlyArray<string>;

  /**
   * @description
   * All that was selected, which stays selected with the copies: the ids of the TextDraws, hidden ones among them
   */
  readonly selection: ReadonlyArray<string>;

  /**
   * @description
   * The ids of the groups that were selected as one
   */
  readonly groups: ReadonlyArray<string>;

  /**
   * @description
   * Where the first of the TextDraws is, in canvas units, by which the places of the copies are made neat
   */
  readonly position: IVector2;

  /**
   * @description
   * Where the rectangle around all that is repeated begins, in canvas units
   */
  readonly start: IVector2;

  /**
   * @description
   * How large that rectangle is, in canvas units
   */
  readonly size: IVector2;

  /**
   * @description
   * How many pixels of the target screen a canvas unit takes on each axis
   */
  readonly unit: IPoint;

  /**
   * @description
   * How many TextDraws of each scope are repeated
   */
  readonly own: Readonly<Record<TScope, number>>;

  /**
   * @description
   * How many TextDraws of each scope the document has with them, before any copy
   */
  readonly total: Readonly<Record<TScope, number>>;
}

/**
 * @description
 * A grid that is more than a server holds
 */
export interface IGridExcess {

  /**
   * @description
   * The scope there would be too many of
   */
  readonly scope: TScope;

  /**
   * @description
   * How many TextDraws of it the document would have
   */
  readonly count: number;
}
