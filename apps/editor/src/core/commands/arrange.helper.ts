import type { ITextDraw } from "@satd/model";

import type { TAlignTarget } from "../enums/align-target.enum.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { partByUnit } from "../group/unit.helper.ts";
import { readMovable } from "../tool/subject.helper.ts";



/**
 * @description
 * List what is selected that is aligned and spread: the TextDraws that show and are not locked, with those of a group that is selected as one together.
 * One that is hidden would only pull the others to a place nobody sees.
 *
 * @returns The TextDraws of each thing, in the order of the document
 */
export function readArranged(): ReadonlyArray<ReadonlyArray<ITextDraw>> {
  const { hidden } = useDocumentStore.getState();

  return partByUnit(readMovable().filter(textdraw => !hidden.has(textdraw.id)));
}

/**
 * @description
 * Count what is selected that can be aligned and spread, a group as one. Where no group is selected it looks at the selection alone, which a button does
 * with every change of the document, to tell whether it is available.
 *
 * @returns How many there are
 */
export function countArranged(): number {
  const { selectedGroups, selection, hidden, locked } = useDocumentStore.getState();

  return selectedGroups.length > 0 ? readArranged().length : selection.reduce((count, id) => hidden.has(id) || locked.has(id) ? count : count + 1, 0);
}

/**
 * @description
 * Read what the settings have several TextDraws aligned to and spread over
 *
 * @returns The rectangle around them all, or the screen
 */
export function readAlignTarget(): TAlignTarget {
  return useSettingsStore.getState().settings.canvas.alignTo;
}
