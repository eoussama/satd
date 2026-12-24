import type { TNullable } from "@eoussama/core";

import type { TPlatform } from "../enums/index.ts";
import type { IShortcut } from "./shortcut.type.ts";



/**
 * @description
 * A shortcut a browser or a system keeps for itself, so that a page cannot count on being told of it
 */
export interface IReservedShortcut {

  /**
   * @description
   * The shortcut that is kept
   */
  readonly shortcut: IShortcut;

  /**
   * @description
   * The kind of platform it is kept on, or null when it is kept on both
   */
  readonly platform: TNullable<TPlatform>;

  /**
   * @description
   * What the browser or the system does with it, in plain words
   */
  readonly reason: string;
}
