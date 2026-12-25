import type { IDocument } from "@satd/model";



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
