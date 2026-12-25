import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw } from "@satd/model";

import type { IField } from "../types/property.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";



/**
 * @description
 * A change to a TextDraw: a function that is given a TextDraw and returns the changed one,
 * or the very TextDraw it was given when nothing of it changes
 *
 * @param textdraw - The TextDraw to change
 * @returns The changed TextDraw
 */
export type TTextDrawEdit = (textdraw: ITextDraw) => ITextDraw;

/**
 * @description
 * Change some TextDraws of a document, each by the same change, and leave the others as they are
 *
 * @param document - The document to change
 * @param ids - The ids of the TextDraws to change
 * @param edit - The change to make to each
 * @returns The changed document, or the same document when the change changes none of them
 */
export function editTextDraws(document: IDocument, ids: ReadonlyArray<string>, edit: TTextDrawEdit): IDocument {
  const picked = new Set(ids);
  let changed = false;

  const textdraws = document.textdraws.map((textdraw) => {
    const edited = picked.has(textdraw.id) ? edit(textdraw) : textdraw;

    changed ||= edited !== textdraw;

    return edited;
  });

  return changed ? { ...document, textdraws } : document;
}

/**
 * @description
 * Make the change that gives a TextDraw a value. A TextDraw that has the value already is left as it is,
 * so that setting what is already set is no step.
 *
 * @param field - The field the value is of
 * @param value - The value to give
 * @returns The change
 */
export function toSetEdit<T>(field: IField<T>, value: T): TTextDrawEdit {
  return textdraw => Object.is(field.read(textdraw), value) ? textdraw : field.write(textdraw, value);
}

/**
 * @description
 * Change the selected TextDraws, each by the same change, as one step that one undo takes back.
 * This is how a field of the properties panel applies an edit to all of what is selected.
 *
 * @param label - What the step is called
 * @param edit - The change to make to each selected TextDraw
 * @param mergeKey - What tells the changes that belong together, such as the letters typed in one field, none unless given
 */
export function changeSelection(label: string, edit: TTextDrawEdit, mergeKey: TNullable<string> = null): void {
  const { selection, change } = useDocumentStore.getState();

  change(label, document => editTextDraws(document, selection, edit), mergeKey);
}

/**
 * @description
 * Move a gesture on the selected TextDraws on: each is changed from what it was when the gesture began.
 * A gesture is begun, committed and canceled on the document store. Without an open gesture this does nothing.
 *
 * @param edit - The change to make to each selected TextDraw as it was when the gesture began
 */
export function updateSelectionGesture(edit: TTextDrawEdit): void {
  const { selection, updateGesture } = useDocumentStore.getState();

  updateGesture(document => editTextDraws(document, selection, edit));
}
