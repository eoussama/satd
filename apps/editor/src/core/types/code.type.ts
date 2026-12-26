import type { TNullable } from "@eoussama/core";
import type { ISheetChange } from "@satd/dsl";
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
   * How much what is to be said matters, or null for what is only good to know
   */
  readonly severity: TNullable<TSeverity>;

  /**
   * @description
   * What is to be said
   */
  readonly title: string;
}

/**
 * @description
 * What became of some code, line by line
 */
export interface ILineChanges {

  /**
   * @description
   * What to replace in the code as it was, in its order, none over another
   */
  readonly changes: ReadonlyArray<ISheetChange>;

  /**
   * @description
   * The lines of the code as it is now that are new or differ, counted from 0, in order
   */
  readonly lines: ReadonlyArray<number>;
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

/**
 * @description
 * What a field Pawn code is typed in is made with
 */
export interface IPawnFieldOptions {

  /**
   * @description
   * What the code is called, for whoever does not see it
   */
  readonly label: string;

  /**
   * @description
   * What the field says while it holds nothing
   */
  readonly hint: string;

  /**
   * @description
   * The code it starts with
   */
  readonly source: string;

  /**
   * @description
   * Where the caret starts in it
   */
  readonly caret: number;

  /**
   * @description
   * Draw the icon of a mark
   *
   * @param severity - How much what it stands for matters, or null for what is only good to know
   * @returns The icon
   */
  readonly drawMark: (severity: TNullable<TSeverity>) => Node;

  /**
   * @description
   * Called with the code each time it is changed in the field
   *
   * @param source - The code
   */
  readonly onChange: (source: string) => void;
}

/**
 * @description
 * A field Pawn code is typed in, once it stands in the page
 */
export interface IPawnFieldView {

  /**
   * @description
   * Show some code, unless it is what the field holds already, and mark its lines
   *
   * @param source - The code
   * @param marks - What its lines are marked with
   */
  readonly update: (source: string, marks: ReadonlyArray<ICodeMark>) => void;

  /**
   * @description
   * Light some lines and bring them into view, or light none
   *
   * @param range - The lines, or null for none
   */
  readonly light: (range: TNullable<ILineRange>) => void;

  /**
   * @description
   * Give the field the focus
   */
  readonly focus: () => void;

  /**
   * @description
   * Take the field out of the page
   */
  readonly dispose: () => void;
}
