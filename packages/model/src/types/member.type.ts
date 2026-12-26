import type { EMemberKind, TMemberKind, TScope } from "../enums/index.ts";
import type { IGroup } from "./group.type.ts";
import type { ITextDraw } from "./textdraw.type.ts";



/**
 * @description
 * What names something that stands in a document or in a group of it: a group and a TextDraw can have the same id
 */
export interface IMemberKey {

  /**
   * @description
   * Whether it is a group or a TextDraw
   */
  readonly kind: TMemberKind;

  /**
   * @description
   * Its id among those of its kind
   */
  readonly id: string;
}

/**
 * @description
 * A TextDraw where it stands in a document or in a group of it
 */
export interface ITextDrawMember {

  /**
   * @description
   * What tells it from a group
   */
  readonly kind: typeof EMemberKind.TEXTDRAW;

  /**
   * @description
   * The TextDraw
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * The scope it is drawn in, as a list of one
   */
  readonly scopes: ReadonlyArray<TScope>;
}

/**
 * @description
 * A group where it stands in a document or in another group, with what is in it
 */
export interface IGroupMember {

  /**
   * @description
   * What tells it from a TextDraw
   */
  readonly kind: typeof EMemberKind.GROUP;

  /**
   * @description
   * The group
   */
  readonly group: IGroup;

  /**
   * @description
   * What is right in it, in the order it is drawn. It is never empty.
   */
  readonly members: ReadonlyArray<TMember>;

  /**
   * @description
   * The scopes of the TextDraws in it at any depth. It holds both for a group that stands in both parts of the layers.
   */
  readonly scopes: ReadonlyArray<TScope>;
}

/**
 * @description
 * What stands right in a document or in a group of it, in the drawing order: a TextDraw, or a group with what is in it
 */
export type TMember = IGroupMember | ITextDrawMember;

/**
 * @description
 * Rearranges what is right in a group, or outside every group
 *
 * @param members - What stands there
 * @returns What is to stand there
 */
export type TArrange = (members: ReadonlyArray<TMember>) => ReadonlyArray<TMember>;
