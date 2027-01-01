import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";

import type { TTokenKind } from "../enums/index.ts";



/**
 * @description
 * What stands in a text and is no letter: a token, a key token with the name after it, or a character the game has no byte for
 */
export interface ITextCode {

  /**
   * @description
   * The place it starts at, in UTF-16 code units from 0
   */
  readonly start: number;

  /**
   * @description
   * The place right after it
   */
  readonly end: number;

  /**
   * @description
   * What the token does, or null for a character the game has no byte for
   */
  readonly kind: TNullable<TTokenKind>;

  /**
   * @description
   * The color the token gives, or null when it gives none
   */
  readonly color: TNullable<TColor>;
}
