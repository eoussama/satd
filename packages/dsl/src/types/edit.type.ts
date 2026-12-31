import type { TNullable, TPrettify } from "@eoussama/core";
import type { IGroup, IPalette, IPicked, ITextDraw, TTextDrawInit } from "@satd/model";

import type { ESheetEditKind, TSheetEffectKind, TSheetProperty } from "../enums/index.ts";
import type { ISheetRange } from "./range.type.ts";
import type { ISheet } from "./sheet.type.ts";



/**
 * @description
 * The fields of a TextDraw an edit can set: any of them but its id, its name and the group it is in.
 * A model preview can be given in part. A color that is given another number follows nothing from then on, by the rules of the model,
 * and what its colors follow is given whole.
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
   * The TextDraw, under an id the sheet does not have yet. The group it says it is in is one that stands at its place.
   * One that says none and is put between two of a group is in the innermost group that holds both.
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

  /**
   * @description
   * The id of the group it is in then, which is one that stands at that place, or null for none.
   * It is the innermost group that holds both what stands before that place and what stands after it unless given.
   */
  readonly group?: TNullable<string>;
}

/**
 * @description
 * The edit that holds TextDraws and groups together in a new group, which stands where the topmost of them stood
 */
export interface ISheetGroupEdit extends IPicked {

  /**
   * @description
   * What tells it from the other edits
   */
  readonly kind: typeof ESheetEditKind.GROUP;

  /**
   * @description
   * The new group: its name, and its id, which no group of the sheet has yet
   */
  readonly group: Pick<IGroup, "id" | "name">;
}

/**
 * @description
 * The edit that takes a group apart and leaves what is in it where it is
 */
export interface ISheetUngroupEdit {

  /**
   * @description
   * What tells it from the other edits
   */
  readonly kind: typeof ESheetEditKind.UNGROUP;

  /**
   * @description
   * The id of the group
   */
  readonly id: string;
}

/**
 * @description
 * The edit that gives a group another name, under the same id
 */
export interface ISheetRenameGroupEdit {

  /**
   * @description
   * What tells it from the other edits
   */
  readonly kind: typeof ESheetEditKind.RENAME_GROUP;

  /**
   * @description
   * The id of the group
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
 * The edit that gives a sheet other palettes. What follows a color of one changes with it, and is free where the color is gone.
 */
export interface ISheetPalettesEdit {

  /**
   * @description
   * What tells it from the other edits
   */
  readonly kind: typeof ESheetEditKind.PALETTES;

  /**
   * @description
   * The palettes the sheet is to have. One it has already is given under the id the sheet gives it, whatever it is called now, and so is each of its colors:
   * those ids are the ones the edits after this one go by. The ones that stay keep their places in the text, and a new one goes behind the one before it.
   */
  readonly palettes: ReadonlyArray<IPalette>;
}

/**
 * @description
 * Something done to a TextDraw, to a group or to the palettes on the canvas, to be written back into a sheet
 */
export type TSheetEdit = ISheetSetEdit | ISheetAddEdit | ISheetRemoveEdit | ISheetRenameEdit | ISheetMoveEdit | ISheetGroupEdit | ISheetUngroupEdit | ISheetRenameGroupEdit | ISheetPalettesEdit;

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
   * The id of the TextDraw it was done to, or of the group
   */
  readonly id: string;

  /**
   * @description
   * Whether it was done to a group, which can be given an id. It is left out for a TextDraw.
   */
  readonly isGroup?: true;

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
