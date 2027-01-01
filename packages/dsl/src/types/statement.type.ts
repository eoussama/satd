import type { TNonEmptyArray, TNullable } from "@eoussama/core";

import type { ESheetStatementKind, TSheetValueKind } from "../enums/index.ts";
import type { ISheetProblem } from "./problem.type.ts";
import type { ISheetRange } from "./range.type.ts";
import type { ISheetToken } from "./token.type.ts";



/**
 * @description
 * A value as it is written, before anything is worked out
 */
export interface ISheetWrittenValue extends ISheetRange {

  /**
   * @description
   * How it is written
   */
  readonly kind: TSheetValueKind;

  /**
   * @description
   * The pieces it is made of: one for a plain value, more for a sign or for arithmetic
   */
  readonly tokens: Readonly<TNonEmptyArray<ISheetToken>>;
}

/**
 * @description
 * The statement that names the document
 */
export interface ISheetNameStatement extends ISheetRange {

  /**
   * @description
   * What tells it from the other statements
   */
  readonly kind: typeof ESheetStatementKind.NAME;

  /**
   * @description
   * Its at-word
   */
  readonly word: ISheetToken;

  /**
   * @description
   * What stands after the at-word, which is one text when the statement is right
   */
  readonly values: ReadonlyArray<ISheetWrittenValue>;
}

/**
 * @description
 * The statement that defines a named value
 */
export interface ISheetDefinitionStatement extends ISheetRange {

  /**
   * @description
   * What tells it from the other statements
   */
  readonly kind: typeof ESheetStatementKind.DEFINITION;

  /**
   * @description
   * The variable it defines, dollar sign included
   */
  readonly word: ISheetToken;

  /**
   * @description
   * What stands after the colon, which is one value when the statement is right, and can be more for a setting of a prefab
   */
  readonly values: ReadonlyArray<ISheetWrittenValue>;
}

/**
 * @description
 * A palette: an at-word, a name, and a block of definitions, each of which names a color
 */
export interface ISheetPaletteStatement extends ISheetRange {

  /**
   * @description
   * What tells it from the other statements
   */
  readonly kind: typeof ESheetStatementKind.PALETTE;

  /**
   * @description
   * The name it is given, or null when it is given none that can be read
   */
  readonly name: TNullable<string>;

  /**
   * @description
   * Where its at-word and its name stand
   */
  readonly head: ISheetRange;

  /**
   * @description
   * Its opening brace
   */
  readonly open: ISheetToken;

  /**
   * @description
   * Whether it has a closing brace of its own, which is then its last character
   */
  readonly closed: boolean;

  /**
   * @description
   * What it defines, in the order it is written
   */
  readonly definitions: ReadonlyArray<ISheetDefinitionStatement>;
}

/**
 * @description
 * The settings of a prefab: an at-word and a block of definitions, each of which names one
 */
export interface ISheetSettingsStatement extends Omit<ISheetPaletteStatement, "kind" | "name"> {

  /**
   * @description
   * What tells it from the other statements
   */
  readonly kind: typeof ESheetStatementKind.SETTINGS;
}

/**
 * @description
 * A declaration: a property, a colon and its values
 */
export interface ISheetDeclarationStatement extends ISheetRange {

  /**
   * @description
   * What tells it from the other statements
   */
  readonly kind: typeof ESheetStatementKind.DECLARATION;

  /**
   * @description
   * The property as it is written
   */
  readonly word: ISheetToken;

  /**
   * @description
   * What stands after the colon
   */
  readonly values: ReadonlyArray<ISheetWrittenValue>;

  /**
   * @description
   * Whether its values cannot be told apart, as when an operator stands outside parentheses.
   * Such a declaration sets nothing.
   */
  readonly broken: boolean;
}

/**
 * @description
 * A rule: a name and a block of declarations, which makes one TextDraw
 */
export interface ISheetRuleStatement extends ISheetRange {

  /**
   * @description
   * What tells it from the other statements
   */
  readonly kind: typeof ESheetStatementKind.RULE;

  /**
   * @description
   * The name of its TextDraw
   */
  readonly name: string;

  /**
   * @description
   * Where its name stands. It is the place of the brace, and empty, for a rule with nothing before its brace.
   */
  readonly head: ISheetRange;

  /**
   * @description
   * Its opening brace
   */
  readonly open: ISheetToken;

  /**
   * @description
   * Whether it has a closing brace of its own, which is then its last character
   */
  readonly closed: boolean;

  /**
   * @description
   * Its declarations, in the order they are written
   */
  readonly declarations: ReadonlyArray<ISheetDeclarationStatement>;
}

/**
 * @description
 * A group: an at-word, a name if it is given one, and a block of declarations, rules and groups
 */
export interface ISheetGroupStatement extends ISheetRange {

  /**
   * @description
   * What tells it from the other statements
   */
  readonly kind: typeof ESheetStatementKind.GROUP;

  /**
   * @description
   * The name it is given, or null when it is given none
   */
  readonly name: TNullable<string>;

  /**
   * @description
   * Where its at-word and its name stand
   */
  readonly head: ISheetRange;

  /**
   * @description
   * Its opening brace
   */
  readonly open: ISheetToken;

  /**
   * @description
   * Whether it has a closing brace of its own, which is then its last character
   */
  readonly closed: boolean;

  /**
   * @description
   * What stands in its block, in the order it is written
   */
  readonly statements: ReadonlyArray<ISheetDeclarationStatement | ISheetRuleStatement | ISheetGroupStatement>;
}

/**
 * @description
 * A statement that stands outside every block
 */
export type TSheetStatement = ISheetNameStatement | ISheetDefinitionStatement | ISheetPaletteStatement | ISheetSettingsStatement | ISheetRuleStatement | ISheetGroupStatement;

/**
 * @description
 * A sheet taken apart into its statements
 */
export interface ISheetStatements {

  /**
   * @description
   * The statements that stand outside every block, in the order they are written.
   * A line that is no statement is not among them: it is told as a problem.
   */
  readonly statements: ReadonlyArray<TSheetStatement>;

  /**
   * @description
   * What is wrong with the text as far as its statements tell
   */
  readonly problems: ReadonlyArray<ISheetProblem>;
}
