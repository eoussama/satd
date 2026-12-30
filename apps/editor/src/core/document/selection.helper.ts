import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw } from "@satd/model";
import type { IRect } from "@satd/snap";

import type { IScreenLayout } from "../types/layout.type.ts";
import type { ISelected } from "../types/selected.type.ts";
import type { IDocumentState } from "../types/state/document-state.type.ts";

import { listGroupTextDraws } from "@satd/model";
import { getBounds } from "@satd/snap";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";



/**
 * @description
 * Make what is to be selected fit a document. An id the document does not have is left out, and so is one that is there a second time
 * and a group that is in another one that is selected. What is in a group that is selected is selected with it.
 *
 * @param selected - What is to be selected
 * @param document - The document the ids are of
 * @returns What can be selected, with the very lists it was given where nothing of them is another
 */
export function repairSelection(selected: ISelected, document: IDocument): ISelected {
  const { selectedGroups, selection } = selected;
  const existing = new Set(document.textdraws.map(textdraw => textdraw.id));
  const inside = selectedGroups.length === 0 ? [] : listGroupTextDraws(document, selectedGroups);
  const kept = [...new Set([...selection, ...inside])].filter(id => existing.has(id));
  const groups = selectedGroups.length === 0 ? selectedGroups : listOutermostGroups(document, selectedGroups);

  return {
    selection: isSameSelection(kept, selection) ? selection : kept,
    selectedGroups: isSameSelection(groups, selectedGroups) ? selectedGroups : groups,
  };
}

/**
 * @description
 * Leave out of some groups those the document does not have, those that are there a second time and those that are in another one of them
 *
 * @param document - The document
 * @param ids - The ids of the groups
 * @returns The ids of the groups that are left, in the order they were given
 */
export function listOutermostGroups(document: IDocument, ids: ReadonlyArray<string>): Array<string> {
  const known = new Map(document.groups.map(group => [group.id, group.group]));
  const listed = new Set(ids);

  return [...listed].filter((id) => {
    let around = known.get(id);

    while (typeof around === "string" && !listed.has(around)) {
      around = known.get(around);
    }

    return around === null;
  });
}

/**
 * @description
 * Find which of the groups that are selected still are once other TextDraws are: those all of whose TextDraws are among them
 *
 * @param document - The document
 * @param groups - The ids of the groups that are selected
 * @param selection - The ids of the TextDraws that are to be selected
 * @returns The ids of the groups that stay selected as one
 */
export function listWholeGroups(document: IDocument, groups: ReadonlyArray<string>, selection: ReadonlyArray<string>): ReadonlyArray<string> {
  const selected = new Set(selection);

  return groups.length === 0 ? groups : groups.filter(id => listGroupTextDraws(document, [id]).every(textdraw => selected.has(textdraw)));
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
 * Take what is to be selected with the very lists of what is selected where they hold the same, for whoever asks by which list it is
 *
 * @param next - What is to be selected
 * @param current - What is selected
 * @returns What is to be selected
 */
export function keepSelected(next: ISelected, current: ISelected): ISelected {
  return {
    selection: isSameSelection(next.selection, current.selection) ? current.selection : next.selection,
    selectedGroups: isSameSelection(next.selectedGroups, current.selectedGroups) ? current.selectedGroups : next.selectedGroups,
  };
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
