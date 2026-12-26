import type { TNullable, TResult } from "@eoussama/core";

import type { PartError } from "../errors/part.error.ts";



/**
 * @description
 * A part of the editor that is not loaded with the rest: a dialog, a picker, or what reads and writes Pawn code
 */
export interface IPart<T> {

  /**
   * @description
   * Settles with the part once it is there, whoever asked for it. It goes on waiting for as long as the part could not be loaded.
   */
  readonly arrival: Promise<T>;

  /**
   * @description
   * Get the part without waiting for it
   *
   * @returns The part, or null while it is not there
   */
  readonly get: () => TNullable<T>;

  /**
   * @description
   * Load the part, unless it is there already
   *
   * @returns A promise that settles with the part, or with an error that says why it could not be loaded
   */
  readonly load: () => Promise<TResult<PartError, T>>;
}
