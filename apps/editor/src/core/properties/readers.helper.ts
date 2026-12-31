import type { ITextDraw } from "@satd/model";

import type { IField } from "../types/property.type.ts";
import type { TTextDrawEdit } from "./edit.helper.ts";
import type { TShared } from "./mixed.helper.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { getSelectedTextDraws } from "../document/selection.helper.ts";
import { changeSelection, updateSelectionGesture } from "./edit.helper.ts";
import { getIgnoredReason } from "./ignored.helper.ts";
import { getShared } from "./mixed.helper.ts";



/*
 * A property of several TextDraws is that of the ones the game reads it for: the model of a card is the one of its picture,
 * and the texts beside that have none, whatever is kept with them. So what is shown is what those share, and what is changed is changed for those.
 * A property the game reads for none of them is that of them all, for whoever has the settings show what is ignored.
 */

/**
 * @description
 * What of a field says which TextDraws it is of
 */
type TReadField = Pick<IField<unknown>, "isOf" | "property">;

/**
 * @description
 * List the TextDraws a field is of among several
 *
 * @param field - The field
 * @param textdraws - The TextDraws
 * @returns The ones the game reads it for. Where that is none it is the ones it would be of, and where there are none of those either, all of them.
 */
export function listReaders(field: TReadField, textdraws: ReadonlyArray<ITextDraw>): ReadonlyArray<ITextDraw> {
  const { property, isOf } = field;
  const own = textdraws.filter(textdraw => isOf?.(textdraw) !== false);
  const readers = own.filter(textdraw => getIgnoredReason(property, textdraw) === null);
  const listed = readers.length === 0 ? own : readers;

  return listed.length === 0 || listed.length === textdraws.length ? textdraws : listed;
}

/**
 * @description
 * Read the value of a field that several TextDraws share, of those the game reads it for
 *
 * @param textdraws - The TextDraws, at least one
 * @param field - The field
 * @returns The value they share, or the mark that they differ
 */
export function getSharedField<T>(textdraws: ReadonlyArray<ITextDraw>, field: Pick<IField<T>, "read"> & TReadField): TShared<T> {
  return getShared(listReaders(field, textdraws), field.read);
}

/**
 * @description
 * Keep a change to the selected TextDraws a field is of
 *
 * @param field - The field that is changed
 * @param edit - The change to make to each
 * @returns The change, which leaves the others as they are
 */
export function toReadersEdit(field: TReadField, edit: TTextDrawEdit): TTextDrawEdit {
  const readers = new Set(listReaders(field, getSelectedTextDraws(useDocumentStore.getState())).map(textdraw => textdraw.id));

  return textdraw => readers.has(textdraw.id) ? edit(textdraw) : textdraw;
}

/**
 * @description
 * Change a field of the selected TextDraws the game reads it for, as one step that one undo takes back.
 * This is how the properties and the command menu apply an edit to what is selected.
 *
 * @param field - The field that is changed, which says what the step is called
 * @param edit - The change to make to each
 * @param mergeKey - What tells the changes that belong together, such as the letters typed in one field, none unless given
 */
export function changeField(field: Pick<IField<unknown>, "action"> & TReadField, edit: TTextDrawEdit, mergeKey?: string): void {
  changeSelection(field.action, toReadersEdit(field, edit), mergeKey);
}

/**
 * @description
 * Move a gesture on a field of the selected TextDraws on: each the game reads it for is changed from what it was when the gesture began
 *
 * @param field - The field that is changed
 * @param edit - The change to make to each as it was then
 */
export function updateFieldGesture(field: TReadField, edit: TTextDrawEdit): void {
  updateSelectionGesture(toReadersEdit(field, edit));
}
