import type { TNullable } from "@eoussama/core";
import type { TSeverity } from "@satd/model";

import type { TCodeTone } from "../enums/code-tone.enum.ts";



/**
 * @description
 * A stretch of code in one color, counted in UTF-16 code units from the start of the code
 */
export interface ICodeSpan {

  /**
   * @description
   * Where the stretch starts
   */
  readonly start: number;

  /**
   * @description
   * Where the stretch ends, which is the place after its last character
   */
  readonly end: number;

  /**
   * @description
   * What the stretch is, which gives it its color
   */
  readonly tone: TCodeTone;
}

/**
 * @description
 * A piece of code as it is shown: some text, and what it is
 */
export interface ICodePiece {

  /**
   * @description
   * The text, with a line feed at the end of each line whatever the code ends its lines with
   */
  readonly text: string;

  /**
   * @description
   * What the text is, or null for text that has no color of its own
   */
  readonly tone: TNullable<TCodeTone>;
}

/**
 * @description
 * Some lines of code that follow one another, which are shown together
 */
export interface ICodeBlock {

  /**
   * @description
   * The first of the lines, counted from 0
   */
  readonly line: number;

  /**
   * @description
   * How many lines there are
   */
  readonly count: number;

  /**
   * @description
   * Where the lines start in the code
   */
  readonly start: number;

  /**
   * @description
   * Where the lines end in the code, the ending of the last one included
   */
  readonly end: number;

  /**
   * @description
   * The stretches of the lines that have a color, in order. One that goes on beyond the lines is told whole.
   */
  readonly spans: ReadonlyArray<ICodeSpan>;
}

/**
 * @description
 * Pawn code taken apart to be shown: its lines, and the blocks it is shown in
 */
export interface ICode {

  /**
   * @description
   * The code itself
   */
  readonly source: string;

  /**
   * @description
   * Where each line starts in the code
   */
  readonly starts: ReadonlyArray<number>;

  /**
   * @description
   * The lines in blocks, one after the other
   */
  readonly blocks: ReadonlyArray<ICodeBlock>;
}

/**
 * @description
 * Some lines of code that follow one another
 */
export interface ILineRange {

  /**
   * @description
   * The first line, counted from 0
   */
  readonly start: number;

  /**
   * @description
   * The line after the last one
   */
  readonly end: number;
}

/**
 * @description
 * A mark beside a line of code: something is to be said of what is there
 */
export interface ICodeMark {

  /**
   * @description
   * The line, counted from 0
   */
  readonly line: number;

  /**
   * @description
   * How much what is to be said matters
   */
  readonly severity: TSeverity;

  /**
   * @description
   * What is to be said
   */
  readonly title: string;
}

/**
 * @description
 * What tells a field of code from others
 */
export interface ICodeFieldOptions {

  /**
   * @description
   * What the code is called, for whoever does not see it
   */
  readonly label: string;

  /**
   * @description
   * What there is to know of the field for whoever does not see it, which is nothing unless given
   */
  readonly description?: string;

  /**
   * @description
   * What the field says while it holds nothing, which is nothing unless given
   */
  readonly hint?: string;

  /**
   * @description
   * Whether a dialog that holds the field gives it the focus as it opens
   */
  readonly isFirst?: boolean;

  /**
   * @description
   * Whether what is typed in it is in the history of the document, so that undo and redo are the editor's in it
   */
  readonly isSettled?: boolean;
}
