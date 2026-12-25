import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";
import type { IRect } from "@satd/snap";

import type { IScreenLayout } from "../types/layout.type.ts";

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
  const kept = selection.filter((id, index) => existing.has(id) && selection.indexOf(id) === index);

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
