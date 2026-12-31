import type { TNullable } from "@eoussama/core";
import type { ICopy, IPiece, IVector2 } from "@satd/model";

import type { TSheetProperty, TSheetValueKind } from "../enums/index.ts";
import type { ISheetRange } from "./range.type.ts";
import type { TSheetScalar } from "./scalar.type.ts";



/**
 * @description
 * A value of a declaration or of a definition, where it stands and what it set
 */
export interface ISheetValue extends ISheetRange {

  /**
   * @description
   * How it is written
   */
  readonly kind: TSheetValueKind;

  /**
   * @description
   * What it set: the number, the color, the text or the switch that was read from it, a place as it is written,
   * before the offset of a group is added. It is null for a value that set nothing: one that could not be read,
   * one too many, or one of a declaration that sets nothing.
   */
  readonly value: TNullable<TSheetScalar>;
}

/**
 * @description
 * A declaration of a rule or of a group, and where it stands
 */
export interface ISheetDeclaration extends ISheetRange {

  /**
   * @description
   * The property it sets, or null when its name is that of no property
   */
  readonly property: TNullable<TSheetProperty>;

  /**
   * @description
   * Where its name stands
   */
  readonly name: ISheetRange;

  /**
   * @description
   * Its values in the order they are written. The first is for the first number of its property, and so on.
   */
  readonly values: ReadonlyArray<ISheetValue>;
}

/**
 * @description
 * The rule of a TextDraw, and where it stands
 */
export interface ISheetRule extends ISheetRange {

  /**
   * @description
   * The id of its TextDraw
   */
  readonly id: string;

  /**
   * @description
   * The name of its TextDraw
   */
  readonly name: string;

  /**
   * @description
   * Where its name stands
   */
  readonly head: ISheetRange;

  /**
   * @description
   * Where its opening brace stands
   */
  readonly open: number;

  /**
   * @description
   * Whether it has a closing brace of its own, which is then its last character
   */
  readonly closed: boolean;

  /**
   * @description
   * The group it stands in, as its place among the groups of the outline, or null when it stands in none
   */
  readonly group: TNullable<number>;

  /**
   * @description
   * What is added to its places: the sum of the origins of the groups around it
   */
  readonly offset: IVector2;

  /**
   * @description
   * Its declarations, in the order they are written
   */
  readonly declarations: ReadonlyArray<ISheetDeclaration>;
}

/**
 * @description
 * A group, and where it stands
 */
export interface ISheetGroup extends ISheetRange {

  /**
   * @description
   * The id of the group of the document it is, or null when no TextDraw stands in it: the document has no such group
   */
  readonly id: TNullable<string>;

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
   * Where its opening brace stands
   */
  readonly open: number;

  /**
   * @description
   * Whether it has a closing brace of its own, which is then its last character
   */
  readonly closed: boolean;

  /**
   * @description
   * The group it stands in, as its place among the groups of the outline, or null when it stands in none
   */
  readonly parent: TNullable<number>;

  /**
   * @description
   * Its origin, counted from the group around it
   */
  readonly origin: IVector2;

  /**
   * @description
   * What it says of the prefab it is a copy of, left out for a group that says nothing of one
   */
  readonly copy?: ICopy;

  /**
   * @description
   * What it says it is of what comes ready-made, left out for a group that says nothing of that
   */
  readonly piece?: IPiece;

  /**
   * @description
   * Which part of the prefab it says it is, in the copy it stands in, left out for one that says none
   */
  readonly part?: string;

  /**
   * @description
   * Its declarations, in the order they are written: its id, its origin and what its rules share
   */
  readonly declarations: ReadonlyArray<ISheetDeclaration>;

  /**
   * @description
   * The TextDraws that stand in it at any depth, each as its place in the document
   */
  readonly rules: ReadonlyArray<number>;
}

/**
 * @description
 * The definition of a named value, and where it stands
 */
export interface ISheetDefinition extends ISheetRange {

  /**
   * @description
   * The name it defines, dollar sign included
   */
  readonly name: string;

  /**
   * @description
   * Its value. The kind is how it is written, and the value what the name holds:
   * a number, a color as a number, or the characters of a text or of a word.
   * It is null for a definition with no value.
   */
  readonly value: TNullable<ISheetValue>;

  /**
   * @description
   * What the name holds a value of: a number, a color, a text or a word.
   * It is null when the definition could not be read.
   */
  readonly holds: TNullable<TSheetValueKind>;
}

/**
 * @description
 * The statement that names the document, and where it stands
 */
export interface ISheetTitle extends ISheetRange {

  /**
   * @description
   * Where its text stands, or null when it has none
   */
  readonly value: TNullable<ISheetRange>;
}

/**
 * @description
 * What maps between the text of a sheet and its TextDraws: where everything that was written stands.
 * See "What the package gives an editor" in docs/dsl.md.
 */
export interface ISheetOutline {

  /**
   * @description
   * The rule of each TextDraw, in the order of the document
   */
  readonly rules: ReadonlyArray<ISheetRule>;

  /**
   * @description
   * The groups, in the order they are written
   */
  readonly groups: ReadonlyArray<ISheetGroup>;

  /**
   * @description
   * The definitions of named values, in the order they are written
   */
  readonly definitions: ReadonlyArray<ISheetDefinition>;

  /**
   * @description
   * The statement that names the document: the last one when there are several, or null when there is none
   */
  readonly name: TNullable<ISheetTitle>;
}
