import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import type { IDocumentState } from "../types/state/document-state.type.ts";

import { EMemberKind, EPieceKind, readHolders } from "@satd/model";
import { isPiece } from "@satd/prefab";
import { useDocumentStore } from "../../state/document.state.ts";
import { findHeld, getSelectedUnits } from "../group/unit.helper.ts";



/**
 * @description
 * Read what is selected where all of it is ready-made, each selected as one
 *
 * @param state - The state of the document, that of the store unless given
 * @returns Their groups, in the order they were selected, or none where anything else is selected
 */
export function readPieces(state: Pick<IDocumentState, "history" | "selectedGroups" | "selection"> = useDocumentStore.getState()): ReadonlyArray<TPieceGroup> {
  if (state.selectedGroups.length === 0) {
    return [];
  }

  const { groups } = state.history.present.state;
  const units = getSelectedUnits(state);
  const pieces = units.flatMap(({ id, kind }) => kind === EMemberKind.GROUP ? groups.filter(isPiece).filter(group => group.id === id) : []);

  return pieces.length === units.length ? pieces : [];
}

/**
 * @description
 * Find what is ready-made around a TextDraw that is a part of it
 *
 * @param document - The document
 * @param textdraw - The TextDraw
 * @returns The group, or null for a TextDraw that is a part of nothing ready-made
 */
export function findPieceAround(document: Pick<IDocument, "groups">, textdraw: Pick<ITextDraw, "group" | "part">): TNullable<TPieceGroup> {
  if (textdraw.part === undefined || textdraw.group === null || !document.groups.some(isPiece)) {
    return null;
  }

  const holder = readHolders(document.groups).get(textdraw.group);

  return document.groups.filter(isPiece).find(({ id }) => id === holder) ?? null;
}

/**
 * @description
 * Check if a TextDraw stands for something ready-made that is selected as one, by itself or in a group that is. That is resized as a whole then,
 * though it may be of this one TextDraw.
 *
 * @param document - The document
 * @param selectedGroups - The ids of the groups that are selected as one
 * @param textdraw - The TextDraw
 * @returns True if it does, false otherwise
 */
export function standsForPiece(document: IDocument, selectedGroups: ReadonlyArray<string>, textdraw: ITextDraw): boolean {
  return selectedGroups.length > 0 && findPieceAround(document, textdraw) !== null && findHeld(document, selectedGroups).has(textdraw.id);
}

/**
 * @description
 * Check if TextDraws are all of rings that are ready-made, which are as wide as they are high however they are resized
 *
 * @param document - The document
 * @param textdraws - The TextDraws
 * @returns True if they are, false otherwise, as where there are none
 */
export function areRings(document: Pick<IDocument, "groups">, textdraws: ReadonlyArray<ITextDraw>): boolean {
  const rings = new Set(document.groups.filter(({ piece }) => piece?.kind === EPieceKind.RADIAL).map(({ id }) => id));
  const holders = rings.size === 0 ? new Map<string, string>() : readHolders(document.groups);

  return textdraws.length > 0 && textdraws.every(({ group, part }) => part !== undefined && group !== null && rings.has(holders.get(group) ?? ""));
}
