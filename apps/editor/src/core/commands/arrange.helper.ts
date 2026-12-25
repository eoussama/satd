import type { ITextDraw } from "@satd/model";

import type { TAlignTarget } from "../enums/align-target.enum.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { readMovable } from "../tool/subject.helper.ts";



/**
 * @description
 * List the selected TextDraws that are aligned and spread: those that show and are not locked.
 * One that is hidden would only pull the others to a place nobody sees.
 *
 * @returns The TextDraws, in the order of the document
 */
export function readArranged(): Array<ITextDraw> {
  const { hidden } = useDocumentStore.getState();

  return readMovable().filter(textdraw => !hidden.has(textdraw.id));
}

/**
 * @description
 * Count the selected TextDraws that can be aligned and spread. It looks at the selection alone, which a button does
 * with every change of the document, to tell whether it is available.
 *
 * @returns How many there are
 */
export function countArranged(): number {
  const { selection, hidden, locked } = useDocumentStore.getState();

  return selection.reduce((count, id) => hidden.has(id) || locked.has(id) ? count : count + 1, 0);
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
