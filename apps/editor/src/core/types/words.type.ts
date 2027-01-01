import type { TNullable } from "@eoussama/core";
import type { ITextShade } from "@satd/layout";
import type { TColor } from "@satd/model";

import type { TWordColor } from "../enums/word-color.enum.ts";



/**
 * @description
 * What the row of dots shows of the words that are selected in a text
 */
export interface IWordColors {

  /**
   * @description
   * The color the text has by itself
   */
  readonly own: TColor;

  /**
   * @description
   * The dot of the color all of the words have, or null where they have several or one that no dot is
   */
  readonly on: TNullable<TWordColor>;

  /**
   * @description
   * Which shade of its color that is, or null where it is that of the text, and where they have several
   */
  readonly shade: TNullable<ITextShade>;

  /**
   * @description
   * Whether another press of the dot that is on makes the words lighter, which the game has not for every color, nor for every place of a line
   */
  readonly hasLighter: boolean;

  /**
   * @description
   * Whether the words can have the color of the text, which the game has no way back to once another was given before them
   */
  readonly hasOwn: boolean;

  /**
   * @description
   * What there is to know before a dot is pressed, or null where that is nothing
   */
  readonly note: TNullable<string>;

  /**
   * @description
   * Whether no color can be given for now, which the note says the reason of
   */
  readonly isBlocked: boolean;
}

/**
 * @description
 * What came of giving the selected words a color
 */
export interface IGivenWords {

  /**
   * @description
   * The text, as the document is to have it, or null where the words were not given the color
   */
  readonly text: TNullable<string>;

  /**
   * @description
   * Where the words start in it
   */
  readonly start: number;

  /**
   * @description
   * Where they end
   */
  readonly end: number;

  /**
   * @description
   * Whether the words had the color of the dot before already
   */
  readonly wasOn: boolean;

  /**
   * @description
   * What is said of it: the color they have, or why they do not have it
   */
  readonly said: string;
}
