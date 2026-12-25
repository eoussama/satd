import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";

import type { TButton, TTokenKind } from "../enums/index.ts";



/**
 * @description
 * A token of a text, as the game reads it
 */
export interface IToken {

  /**
   * @description
   * What the token does
   */
  readonly kind: TTokenKind;

  /**
   * @description
   * The byte right after the opening tilde, which alone decides what the token does.
   * It is 0 when the text ends at the tilde.
   */
  readonly letter: number;

  /**
   * @description
   * Where the text goes on: the place right after the closing tilde.
   * It is the end of the text when nothing closes the token.
   */
  readonly end: number;

  /**
   * @description
   * The color a color token gives, with a full alpha, or null for any other token
   */
  readonly color: TNullable<TColor>;

  /**
   * @description
   * The button a button token draws, or null for any other token
   */
  readonly button: TNullable<TButton>;
}
