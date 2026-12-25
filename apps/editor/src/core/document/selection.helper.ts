import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw } from "@satd/model";
import type { IRect } from "@satd/snap";

import type { IScreenLayout } from "../types/layout.type.ts";
import type { IDocumentState } from "../types/state/document-state.type.ts";

import { getBounds } from "@satd/snap";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";



/**
 * @description
 * Leave out of a selection what cannot be selected: the id of a TextDraw the document does not have,
 * and an id that is there a second time. What is left keeps its order.
 *
 * @param selection - The ids to select
 * @param document - The document the ids are of
 * @returns The ids that can be selected, or the same list when that is all of them
 */
export function repairSelection(selection: ReadonlyArray<string>, document: IDocument): ReadonlyArray<string> {
  const existing = new Set(document.textdraws.map(textdraw => textdraw.id));
  const kept = [...new Set(selection)].filter(id => existing.has(id));

  return kept.length === selection.length ? selection : kept;
}

/**
 * @description
 * Check if two selections are the same: the same ids, in the same order
 *
 * @param first - A selection
 * @param second - Another selection
 * @returns True if nothing tells the two apart, false otherwise
 */
export function isSameSelection(first: ReadonlyArray<string>, second: ReadonlyArray<string>): boolean {
  return first.length === second.length && first.every((id, index) => id === second[index]);
}

/**
 * @description
 * Find the rectangle that holds every selected TextDraw, each where the layout puts it
 *
 * @param selection - The ids of the selected TextDraws
 * @param document - The document the ids are of
 * @param layout - The layout of the document on the target screen
 * @returns The rectangle around the selection, in world units, or null when the document has none of the TextDraws
 */
export function getSelectionBounds(selection: ReadonlyArray<string>, document: IDocument, layout: IScreenLayout): TNullable<IRect> {
  const selected = new Set(selection);

  return getBounds(document.textdraws.filter(textdraw => selected.has(textdraw.id)).map(textdraw => getTextDrawBounds(textdraw, layout)));
}

/**
 * @description
 * The selected TextDraws that were found last for each list of TextDraws, with the selection they were found for
 */
const found = new WeakMap<ReadonlyArray<ITextDraw>, { readonly selection: ReadonlyArray<string>; readonly textdraws: ReadonlyArray<ITextDraw> }>();

/**
 * @description
 * Find the selected TextDraws of a document, in the order of the document. They are looked for once for each state,
 * however many ask, as every number of the properties does with every move of a drag.
 *
 * @param state - The state of the document
 * @returns The selected TextDraws, none when nothing is selected
 */
export function getSelectedTextDraws(state: Pick<IDocumentState, "history" | "selection">): ReadonlyArray<ITextDraw> {
  const { textdraws } = state.history.present.state;
  const known = found.get(textdraws);

  if (known !== undefined && known.selection === state.selection) {
    return known.textdraws;
  }

  const selected = new Set(state.selection);
  const next = selected.size === 0 ? [] : textdraws.filter(textdraw => selected.has(textdraw.id));

  found.set(textdraws, { selection: state.selection, textdraws: next });

  return next;
}
