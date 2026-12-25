import type { TSkipReason } from "../enums/index.ts";
import type { ISurface } from "./surface.type.ts";



/**
 * @description
 * A command of a display list that was not painted
 */
export interface ISkip {

  /**
   * @description
   * The place of the command in the list
   */
  readonly index: number;

  /**
   * @description
   * Why it was not painted
   */
  readonly reason: TSkipReason;
}

/**
 * @description
 * What painting a display list on a surface gives
 */
export interface IPainting {

  /**
   * @description
   * The surface with the list painted on it. It is a new one: the surface that was painted on is left as it was.
   */
  readonly surface: ISurface;

  /**
   * @description
   * The commands that were not painted, in the order of the list
   */
  readonly skipped: ReadonlyArray<ISkip>;
}
