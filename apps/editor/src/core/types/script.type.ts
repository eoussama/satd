import type { TNullable } from "@eoussama/core";
import type { IGroup, IPalette, ITextDraw, TColor, TSeverity } from "@satd/model";
import type { IPawnIssue } from "@satd/pawn";

import type { ICodeMark, ILineRange } from "./code.type.ts";
import type { IExportSettings } from "./export.type.ts";
import type { IKnownPrefab } from "./prefab.type.ts";



/**
 * @description
 * Something there is to say of the code, in the words of the pawn package
 */
export interface IScriptIssue extends Omit<IPawnIssue, "severity"> {

  /**
   * @description
   * How much it matters, or null for what only tells where the code goes by a script or leaves it
   */
  readonly severity: TNullable<TSeverity>;
}

/**
 * @description
 * TextDraws written as Pawn code, the way a project is exported
 */
export interface IScript {

  /**
   * @description
   * The code
   */
  readonly code: string;

  /**
   * @description
   * What could not be written as the TextDraws have it, and what is not as in the script they were imported from
   */
  readonly issues: ReadonlyArray<IScriptIssue>;

  /**
   * @description
   * How many of the TextDraws are not in the script the others are written under the names of, or null for code that goes by no script
   */
  readonly added: TNullable<number>;

  /**
   * @description
   * How many of the TextDraws are in that script and are written under another name than it has for them, as one whose place another has
   */
  readonly renamed: number;

  /**
   * @description
   * The lines that create and set each TextDraw, by its id
   */
  readonly places: ReadonlyMap<string, ILineRange>;

  /**
   * @description
   * The name each color of a palette has in the code, by what toDefineKey tells it by. One the code does not define is not among them.
   */
  readonly defined: ReadonlyMap<string, string>;
}

/**
 * @description
 * What a script is written from
 */
export interface IScriptSource {

  /**
   * @description
   * The TextDraws, in the order of the document
   */
  readonly textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * Every TextDraw of the document, which the names of a script are given out among
   */
  readonly design: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * The groups of the document, whose names are written over what is in them
   */
  readonly groups: ReadonlyArray<IGroup>;

  /**
   * @description
   * The palettes of the document, by whose names the colors can be written
   */
  readonly palettes: ReadonlyArray<IPalette>;

  /**
   * @description
   * The prefabs of this browser, which tell what in a copy is ready-made, or none where the document has no copy of one
   */
  readonly prefabs: ReadonlyArray<IKnownPrefab>;

  /**
   * @description
   * How the project is exported
   */
  readonly settings: IExportSettings;

  /**
   * @description
   * The color what a player points at takes, which the code that shows the screen to a player has
   */
  readonly hoverColor: TColor;

  /**
   * @description
   * The id of the project the TextDraws are of
   */
  readonly project: string;

  /**
   * @description
   * What is selected, when only that is written, or null when every TextDraw of the document is
   */
  readonly picked: TNullable<ReadonlyArray<string>>;
}

/**
 * @description
 * The script of the project that is edited, with what it was written from
 */
export interface ILiveScript extends IScript, IScriptSource {}

/**
 * @description
 * Something that could not be written as a TextDraw has it, or is not as in its script, as it is listed under the code
 */
export interface IScriptNote {

  /**
   * @description
   * The id of the TextDraw, or null when it is about none in particular
   */
  readonly id: TNullable<string>;

  /**
   * @description
   * What the TextDraw is called, or the document when it is about none
   */
  readonly name: string;

  /**
   * @description
   * How much it matters, or null for what is only good to know
   */
  readonly severity: TNullable<TSeverity>;

  /**
   * @description
   * What became of it, in plain words
   */
  readonly message: string;
}

/**
 * @description
 * The lines of a TextDraw in the code
 */
export interface IScriptPlace extends ILineRange {

  /**
   * @description
   * The id of the TextDraw
   */
  readonly id: string;
}

/**
 * @description
 * What a field knows of the code it shows
 */
export interface IScriptLines {

  /**
   * @description
   * The lines of each TextDraw, in the order of the code
   */
  readonly places: ReadonlyArray<IScriptPlace>;

  /**
   * @description
   * What stands beside the lines something is said of, by the line, counted from 0
   */
  readonly marks: ReadonlyMap<number, ICodeMark>;
}

/**
 * @description
 * What a field the exported code shows in is made with
 */
export interface IScriptFieldOptions {

  /**
   * @description
   * Whether the code and the canvas have one selection: a click in the lines of a TextDraw selects it, and the lines of what is selected are marked.
   * Without it only the lines that are gone to are.
   */
  readonly selects: boolean;

  /**
   * @description
   * Draw the icon of a mark
   *
   * @param severity - How much what it stands for matters, or null for what is only good to know
   * @returns The icon
   */
  readonly drawMark: (severity: TNullable<TSeverity>) => Node;
}

/**
 * @description
 * A field the exported code shows in, once it stands in the page
 */
export interface IScriptFieldView {

  /**
   * @description
   * Bring the lines of a TextDraw into view and mark them, without the focus. Where the code selects, the TextDraw is selected for that.
   *
   * @param id - The id of the TextDraw
   */
  readonly goTo: (id: string) => void;

  /**
   * @description
   * Take the field out of the page
   */
  readonly dispose: () => void;
}
