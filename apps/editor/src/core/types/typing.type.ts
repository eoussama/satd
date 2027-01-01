import type { TNullable } from "@eoussama/core";
import type { ITextCode } from "@satd/layout";



/**
 * @description
 * A part of a text: the place it starts at, and the one right after it, in UTF-16 code units from 0
 */
export type TTextRange = readonly [start: number, end: number];

/**
 * @description
 * What stands in a text that is typed on the canvas and is no letter: a token, a character the game has not, a new line, or a tilde alone
 */
export interface ITypedCode extends ITextCode {

  /**
   * @description
   * Whether it is a new line, which the field that is typed in has as one
   */
  readonly isBreak: boolean;

  /**
   * @description
   * Whether it is a tilde that has no other one, which the game shows an error for in place of the text
   */
  readonly isStray: boolean;
}

/**
 * @description
 * What is drawn of a text while it is typed, and what stands in it
 */
export interface IDrawnText {

  /**
   * @description
   * The text, as the document has it
   */
  readonly text: string;

  /**
   * @description
   * What is drawn of it, or null where that is all of it
   */
  readonly drawn: TNullable<string>;

  /**
   * @description
   * What of the text is not in what is drawn, from the start on
   */
  readonly cuts: ReadonlyArray<TTextRange>;

  /**
   * @description
   * The code that is being typed and has no end yet, or null while none is. It is no stray tilde, and none of the codes.
   */
  readonly open: TNullable<TTextRange>;

  /**
   * @description
   * What stands in the text and is no letter, from the start on
   */
  readonly codes: ReadonlyArray<ITypedCode>;
}

/**
 * @description
 * The text that is typed right on the canvas, with where the caret is in it. All places are those of the text of the document.
 */
export interface ITyped extends IDrawnText {

  /**
   * @description
   * The id of the TextDraw it is the text of
   */
  readonly id: string;

  /**
   * @description
   * Where what is selected starts, which is where the caret is while nothing is
   */
  readonly start: number;

  /**
   * @description
   * Where what is selected ends
   */
  readonly end: number;

  /**
   * @description
   * Whether the caret is at the start of what is selected, and not at its end
   */
  readonly isBackward: boolean;

  /**
   * @description
   * What an input method composes, until it is done with it, or null while it composes nothing
   */
  readonly composed: TNullable<TTextRange>;

  /**
   * @description
   * Whether the caret shows now, which comes and goes
   */
  readonly isLit: boolean;

  /**
   * @description
   * Whether the window has the keyboard
   */
  readonly isActive: boolean;
}
