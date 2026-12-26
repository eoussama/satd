import type { TPartFailure } from "../enums/part-failure.enum.ts";

import { EPartFailure } from "../enums/part-failure.enum.ts";



/**
 * @description
 * What is said of each failure, after what could not be loaded: why, or what to do about it
 */
const MESSAGES: Readonly<Record<TPartFailure, string>> = {
  [EPartFailure.UNREACHED]: "Check the connection and try again.",
  [EPartFailure.HELD]: "Reload SATD to try again: your project is kept.",
  [EPartFailure.REPLACED]: "SATD was updated since this window was opened. Reload to go on in the new version: your project is kept.",
};

/**
 * @description
 * Error returned when a part of the editor that is loaded once it is asked for could not be
 */
export class PartError extends Error {
  override name = "PartError";

  /**
   * @description
   * Whether asking for the part again is of no use, and only opening the editor again gets it
   */
  readonly needsReload: boolean;

  /**
   * @description
   * Create a part error
   *
   * @param failure - Why the part could not be loaded
   */
  constructor(failure: TPartFailure) {
    super(MESSAGES[failure]);
    this.needsReload = failure !== EPartFailure.UNREACHED;
  }
}
