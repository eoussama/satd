import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw } from "@satd/model";

import type { IHandled } from "../types/handled.type.ts";
import type { IScreenLayout } from "../types/layout.type.ts";
import type { IDocumentState } from "../types/state/document-state.type.ts";

import { standsForPiece } from "../piece/read.helper.ts";
import { getJointBounds } from "../textdraw/joint.helper.ts";
import { EVERY_HANDLE, getFrameRect, getResizeFrame } from "./frame.helper.ts";



/**
 * @description
 * List the selected TextDraws the pointer can move and resize: those that are shown and not locked
 *
 * @param textdraws - The TextDraws of the document
 * @param state - What is selected, hidden and locked
 * @returns The TextDraws, in the order of the document
 */
export function listHandled(textdraws: ReadonlyArray<ITextDraw>, state: Pick<IDocumentState, "selection" | "hidden" | "locked">): ReadonlyArray<ITextDraw> {
  const { selection, hidden, locked } = state;

  if (selection.length === 0) {
    return [];
  }

  const selected = new Set(selection);

  return textdraws.filter(({ id }) => selected.has(id) && !hidden.has(id) && !locked.has(id));
}

/**
 * @description
 * Tell where the handles on the canvas are, and which there are:
 *
 * - On the one selected TextDraw, around what its handles resize, with those that change something of it.
 *   One that is selected with others that are all locked or hidden is alone too.
 * - Around several, on the rectangle that holds everything the game draws of them. They are scaled together, by every handle.
 *   So is what is ready-made and selected as one, though it may be a single TextDraw.
 *
 * What is locked or hidden has no part in it.
 *
 * @param document - The document
 * @param state - What is selected, hidden and locked
 * @param layout - The layout of the document on the target screen
 * @returns What the handles are on, or null when there are none
 */
export function getHandled(document: IDocument, state: Pick<IDocumentState, "selection" | "selectedGroups" | "hidden" | "locked">, layout: IScreenLayout): TNullable<IHandled> {
  const handled = listHandled(document.textdraws, state);
  const [first] = handled;

  if (first !== undefined && handled.length === 1 && !standsForPiece(document, state.selectedGroups, first)) {
    const frame = getResizeFrame(first, layout);

    return frame === null ? null : { textdraws: handled, rect: getFrameRect(frame), handles: frame.handles, isScaled: false };
  }

  const rect = getJointBounds(handled, layout, document.groups);

  return rect === null ? null : { textdraws: handled, rect, handles: EVERY_HANDLE, isScaled: true };
}
