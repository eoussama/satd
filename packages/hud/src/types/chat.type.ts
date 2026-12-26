import type { TNullable } from "@eoussama/core";
import type { IRectangle } from "@satd/layout";
import type { TColor } from "@satd/model";

import type { IInterfaceFont } from "./interface-font.type.ts";



/**
 * @description
 * Words in one color
 */
export interface IColoredText {

  /**
   * @description
   * The words. Only the characters from the space to the tilde are drawn.
   */
  readonly text: string;

  /**
   * @description
   * Their color, which is solid
   */
  readonly color: TColor;
}

/**
 * @description
 * A line of the chat
 */
export interface IChatLine {

  /**
   * @description
   * The player who says it, whose name stands in a color of its own with a colon after it, or null for a line of the server or of the client
   */
  readonly author: TNullable<IColoredText>;

  /**
   * @description
   * What it says, which can go from one color to another
   */
  readonly words: ReadonlyArray<IColoredText>;
}

/**
 * @description
 * A letter of the client's interface where it stands
 */
export interface IPlacedLetter {

  /**
   * @description
   * The character
   */
  readonly character: string;

  /**
   * @description
   * Where the pen is, in whole pixels from the left edge of the screen
   */
  readonly x: number;

  /**
   * @description
   * Its color
   */
  readonly color: TColor;
}

/**
 * @description
 * A line of letters where it stands
 */
export interface IPlacedLine {

  /**
   * @description
   * The top of the line, in whole pixels from the top of the screen
   */
  readonly top: number;

  /**
   * @description
   * Where its last letter ends, in whole pixels from the left edge of the screen
   */
  readonly end: number;

  /**
   * @description
   * Its letters, from left to right
   */
  readonly letters: ReadonlyArray<IPlacedLetter>;
}

/**
 * @description
 * What shows while a player types: the line they type in, and the bar the chat is scrolled with. It is in whole pixels.
 */
export interface ITypingLayout {

  /**
   * @description
   * The frame around the line
   */
  readonly box: IRectangle;

  /**
   * @description
   * The cursor, which stands where nothing is typed yet
   */
  readonly cursor: IRectangle;

  /**
   * @description
   * The bar beside the chat
   */
  readonly bar: IRectangle;

  /**
   * @description
   * The arrow at the upper end of the bar
   */
  readonly up: IRectangle;

  /**
   * @description
   * The arrow at the lower end of the bar
   */
  readonly down: IRectangle;

  /**
   * @description
   * What is dragged on the bar, which stands at the lower end while the newest line shows
   */
  readonly thumb: IRectangle;
}

/**
 * @description
 * Where the chat of the client is on a screen, in whole pixels
 */
export interface IChatLayout {

  /**
   * @description
   * The font it is written in
   */
  readonly font: IInterfaceFont;

  /**
   * @description
   * How thick the black outline of its letters is, in pixels: 1 or 2
   */
  readonly outline: number;

  /**
   * @description
   * The lines that show, the oldest first. The newest is at the bottom of the page, and a page that is not full is empty at its top.
   */
  readonly lines: ReadonlyArray<IPlacedLine>;
}
