import type { TNullable } from "@eoussama/core";
import type { ITextCode } from "@satd/layout";
import type { IDocument, ITextDraw } from "@satd/model";
import type { IPoint } from "@satd/viewport";



/**
 * @description
 * A part of a text: the place it starts at, and the one right after it, in UTF-16 code units from 0
 */
export type TTextRange = readonly [start: number, end: number];

/**
 * @description
 * A text that can be typed right on the canvas: the TextDraw that has the letters, and where what is typed in them goes
 */
export interface ITypingAim {

  /**
   * @description
   * The TextDraw
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * What it is the text of is called: the TextDraw, or what is ready-made and has it as its text
   */
  readonly name: string;

  /**
   * @description
   * What the step is called that what is typed makes
   */
  readonly action: string;

  /**
   * @description
   * Change a document to what is typed, as the field of that text in the properties does
   *
   * @param document - The document
   * @param text - What the text says from then on
   * @returns The document, which is the very one it was where it says that already
   */
  readonly write: (document: IDocument, text: string) => IDocument;

  /**
   * @description
   * Tells whether what is typed still goes there, as the document is now. It does for as long as the TextDraw is there, unless this is given.
   *
   * @returns True if it does, false otherwise
   */
  readonly isOpen?: () => boolean;
}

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
   * Whether what is selected was given a color just now, which a tint over the letters would change
   */
  readonly isColored: boolean;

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

/**
 * @description
 * A line of the text that is typed, as it is on the canvas. Its places are those of the text of the document.
 */
export interface IShownLine {

  /**
   * @description
   * The place the line starts at
   */
  readonly start: number;

  /**
   * @description
   * The place it ends at, which is the one the next line starts at where it wrapped, and the one before the new line where that ended it
   */
  readonly end: number;

  /**
   * @description
   * Whether it wrapped
   */
  readonly isWrapped: boolean;

  /**
   * @description
   * The top of the line, in world units
   */
  readonly top: number;

  /**
   * @description
   * Tell how far across a caret stands
   *
   * @param place - The place in the text, from the start of the line to its end
   * @returns Where it stands, in world units
   */
  readonly toX: (place: number) => number;
}

/**
 * @description
 * Where a caret stands at every place of the text that is typed
 */
export interface IShownText {

  /**
   * @description
   * The lines, from the top one down, at least one
   */
  readonly lines: ReadonlyArray<IShownLine>;

  /**
   * @description
   * How far down the next line is, in world units, which is below zero where the lines go up
   */
  readonly pitch: number;
}

/**
 * @description
 * Where a key takes the caret
 */
export interface ICaretMove {

  /**
   * @description
   * The place in the text
   */
  readonly to: number;

  /**
   * @description
   * How far across the keys that go from line to line have set out from, in world units, or null for any other key
   */
  readonly goal: TNullable<number>;
}

/**
 * @description
 * What a key that deletes takes out, where that is not left to the browser
 */
export interface IDeletion {

  /**
   * @description
   * The part of the text, which can be empty
   */
  readonly range: TTextRange;

  /**
   * @description
   * Whether it is a code, which is only selected at first and goes with the next press
   */
  readonly isCode: boolean;
}

/**
 * @description
 * A code that is written out at the caret
 */
export interface IWrittenCode {

  /**
   * @description
   * What it says
   */
  readonly text: string;

  /**
   * @description
   * Whether the game has nothing for it: a tilde alone, or a character that is in none of its fonts
   */
  readonly isWrong: boolean;
}

/**
 * @description
 * The codes at the caret, which are written out there
 */
export interface IWritten {

  /**
   * @description
   * Those before the caret, or before the one that is selected
   */
  readonly before: ReadonlyArray<IWrittenCode>;

  /**
   * @description
   * The one that is selected, or null while there is a caret
   */
  readonly selected: TNullable<IWrittenCode>;

  /**
   * @description
   * Those after it
   */
  readonly after: ReadonlyArray<IWrittenCode>;
}

/**
 * @description
 * The field behind the text that is typed on the canvas, which has the keyboard and which nobody sees. Places are those of the text of the document.
 */
export interface ITypingField {

  /**
   * @description
   * Have the stores know what it holds and where its caret is
   */
  readonly refresh: () => void;

  /**
   * @description
   * Read the text it holds
   *
   * @returns The text, as the document would have it
   */
  readonly readText: () => string;

  /**
   * @description
   * Take another text, which something else gave the TextDraw, and leave the caret as near to where it was as that has room for
   *
   * @param text - The text
   */
  readonly take: (text: string) => void;

  /**
   * @description
   * Select a part of the text, or put the caret somewhere
   *
   * @param start - Where the part starts
   * @param end - Where it ends, which is where it starts for a caret
   * @param isBackward - Whether the caret is at its start, which it is not unless given
   */
  readonly select: (start: number, end: number, isBackward?: boolean) => void;

  /**
   * @description
   * Take another text as one change that was typed, which the undo of the field takes back, with a part of it selected
   *
   * @param text - The text
   * @param start - Where the part starts
   * @param end - Where it ends
   */
  readonly put: (text: string, start: number, end: number) => void;

  /**
   * @description
   * Have it lie under the pointer for a moment, so that the menu the browser opens for a right click there is that of a field
   *
   * @param place - Where the pointer is, in CSS pixels from the corner of the stage
   */
  readonly lend: (place: IPoint) => void;

  /**
   * @description
   * Hear of nothing anymore
   */
  readonly dispose: () => void;
}

/**
 * @description
 * What a pointer does in the text that is typed on the canvas
 */
export interface ITextPress {

  /**
   * @description
   * Take a press of the main button, if it is in the text
   *
   * @param event - The pointer going down
   * @param place - Where, in CSS pixels from the corner of the stage
   * @returns True if it is taken, false where it is for something else
   */
  readonly press: (event: PointerEvent, place: IPoint) => boolean;

  /**
   * @description
   * Check if a place of the stage is over the text, or right beside it
   *
   * @param place - The place, in CSS pixels from the corner of the stage
   * @returns True if it is, false otherwise
   */
  readonly isOver: (place: IPoint) => boolean;

  /**
   * @description
   * Check if a press is selecting, which it is until it is let go of
   *
   * @returns True if one is, false otherwise
   */
  readonly isSelecting: () => boolean;

  /**
   * @description
   * Let go of a press that selects, as when a second finger goes down
   */
  readonly release: () => void;

  /**
   * @description
   * Hear of nothing anymore
   */
  readonly dispose: () => void;
}
