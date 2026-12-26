import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TSeverity } from "@satd/model";
import type { IPawnIssue } from "@satd/pawn";

import type { ILineRange } from "./code.type.ts";
import type { IExportSettings } from "./export.type.ts";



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
   * What could not be written as the TextDraws have it, in the words of the pawn package
   */
  readonly issues: ReadonlyArray<IPawnIssue>;

  /**
   * @description
   * The lines that create and set each TextDraw, by its id
   */
  readonly places: ReadonlyMap<string, ILineRange>;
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
   * How the project is exported
   */
  readonly settings: IExportSettings;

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
 * Something that could not be written as a TextDraw has it, as it is listed under the code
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
   * How much it matters
   */
  readonly severity: TSeverity;

  /**
   * @description
   * What became of it, in plain words
   */
  readonly message: string;
}
