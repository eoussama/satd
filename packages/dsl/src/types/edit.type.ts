import type { TPrettify } from "@eoussama/core";
import type { ITextDraw, TTextDrawInit } from "@satd/model";

import type { ESheetEditKind, TSheetEffectKind, TSheetProperty } from "../enums/index.ts";
import type { ISheetRange } from "./range.type.ts";
import type { ISheet } from "./sheet.type.ts";



/**
 * @description
 * The fields of a TextDraw an edit can set: any of them but its id, its name and the group it is in.
 * A model preview can be given in part.
 */
export type TSheetSetFields = TPrettify<Omit<TTextDrawInit, "group" | "id" | "name">>;

/**
 * @description
 * The edit that gives some fields of a TextDraw other values
 */
export interface ISheetSetEdit {

  /**
   * @description
   * What tells it from the other edits
   */
  readonly kind: typeof ESheetEditKind.SET;

  /**
   * @description
   * The id of the TextDraw
   */
  readonly id: string;

  /**
   * @description
   * The fields to set, each with its new value. A float is taken as the float32 nearest to it.
   */
  readonly fields: TSheetSetFields;
}

/**
 * @description
 * The edit that puts a new TextDraw into the order
 */
export interface ISheetAddEdit {

  /**
   * @description
   * What tells it from the other edits
   */
  readonly kind: typeof ESheetEditKind.ADD;

  /**
   * @description
   * The TextDraw, under an id the sheet does not have yet
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * The place it takes in the order, from 0 for the first to the number of TextDraws for the last
   */
  readonly index: number;
}

/**
 * @description
 * The edit that takes a TextDraw out
 */
export interface ISheetRemoveEdit {

  /**
   * @description
   * What tells it from the other edits
   */
  readonly kind: typeof ESheetEditKind.REMOVE;

  /**
   * @description
   * The id of the TextDraw
   */
  readonly id: string;
}

/**
 * @description
 * The edit that gives a TextDraw another name, under the same id
 */
export interface ISheetRenameEdit {

  /**
   * @description
   * What tells it from the other edits
   */
  readonly kind: typeof ESheetEditKind.RENAME;

  /**
   * @description
   * The id of the TextDraw
   */
  readonly id: string;

  /**
   * @description
   * Its new name
   */
  readonly name: string;
}

/**
 * @description
 * The edit that puts a TextDraw at another place in the order
 */
export interface ISheetMoveEdit {

  /**
   * @description
   * What tells it from the other edits
   */
  readonly kind: typeof ESheetEditKind.MOVE;

  /**
   * @description
   * The id of the TextDraw
   */
  readonly id: string;

  /**
   * @description
   * The place it takes in the order once it is taken out of it, from 0 for the first
   */
  readonly index: number;
}

/**
 * @description
 * Something done to a TextDraw on the canvas, to be written back into a sheet
 */
export type TSheetEdit = ISheetSetEdit | ISheetAddEdit | ISheetRemoveEdit | ISheetRenameEdit | ISheetMoveEdit;

/**
 * @description
 * One replacement in the text of a sheet: the stretch to take out, and what to put in its place
 */
export interface ISheetChange extends ISheetRange {

  /**
   * @description
   * What stands there instead. It is empty when the stretch is only taken out.
   */
  readonly text: string;
}

/**
 * @description
 * Something a write-back changed beyond what it was asked for
 */
export interface ISheetEffect {

  /**
   * @description
   * What was done
   */
  readonly kind: TSheetEffectKind;

  /**
   * @description
   * The id of the TextDraw it was done to
   */
  readonly id: string;

  /**
   * @description
   * The property it was done to
   */
  readonly property: TSheetProperty;
}

/**
 * @description
 * A sheet after edits were written into it
 */
export interface ISheetEdited {

  /**
   * @description
   * The new text
   */
  readonly source: string;

  /**
   * @description
   * What to replace in the old text to get the new one, in the order of the old text, none over another.
   * Everything they do not cover is the old text, byte for byte.
   */
  readonly changes: ReadonlyArray<ISheetChange>;

  /**
   * @description
   * The new text as it parses: its document is the old one with the edits, and nothing else changed
   */
  readonly sheet: ISheet;

  /**
   * @description
   * What was changed beyond what the edits name
   */
  readonly effects: ReadonlyArray<ISheetEffect>;

  /**
   * @description
   * Whether the whole sheet was printed anew in canonical form, because the edits could not be written in place
   */
  readonly reprinted: boolean;
}
