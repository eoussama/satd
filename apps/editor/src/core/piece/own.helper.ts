import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";
import type { TCopyChanged, TPieceGroup } from "@satd/prefab";

import type { ICopyDifference } from "../types/prefab.type.ts";
import type { IDocumentState } from "../types/state/document-state.type.ts";

import { EMemberKind } from "@satd/model";
import { ECopyChange, isPiece, listByHand, putPieceBack, readParts } from "@satd/prefab";
import { useDocumentStore } from "../../state/document.state.ts";
import { getSelectedUnits } from "../group/unit.helper.ts";
import { sayChange } from "../prefab/change-words.helper.ts";
import { findPieceAround } from "./read.helper.ts";



/**
 * @description
 * Something ready-made that is meant by what is selected
 */
export interface IMeantPiece {

  /**
   * @description
   * Its group
   */
  readonly group: TPieceGroup;

  /**
   * @description
   * The part that is meant of it, or null when it is all of it
   */
  readonly part: TNullable<string>;
}

/**
 * @description
 * Read what is ready-made that is meant by what is selected: each that is selected as one, and the one around each part that is selected by itself
 *
 * @param state - The document with what is selected, those of the store unless given
 * @returns Each with what is meant of it
 */
export function readMeantPieces(state: Pick<IDocumentState, "history" | "selectedGroups" | "selection"> = useDocumentStore.getState()): ReadonlyArray<IMeantPiece> {
  const document = state.history.present.state;

  if (!document.groups.some(isPiece)) {
    return [];
  }

  const drawn = new Map(document.textdraws.map(textdraw => [textdraw.id, textdraw]));

  return getSelectedUnits(state).flatMap(({ id, kind }): ReadonlyArray<IMeantPiece> => {
    if (kind === EMemberKind.GROUP) {
      return document.groups.filter(isPiece).filter(group => group.id === id).map(group => ({ group, part: null }));
    }

    const textdraw = drawn.get(id);
    const around = textdraw === undefined ? null : findPieceAround(document, textdraw);

    return around === null ? [] : [{ group: around, part: textdraw?.part ?? null }];
  });
}

/**
 * @description
 * List what was changed by hand on something ready-made, of the part of it that is meant
 *
 * @param document - The document
 * @param meant - What is meant
 * @returns The changes
 */
export function listHeldBy(document: IDocument, meant: IMeantPiece): ReadonlyArray<TCopyChanged> {
  const { group, part } = meant;

  return listByHand(document, group.id).filter(change => part === null || (change.kind === ECopyChange.FIELD && change.part === part));
}

/**
 * @description
 * Say in words what was changed by hand on something ready-made
 *
 * @param document - The document
 * @param meant - What is meant
 * @returns Each change with what it was made on, which is a part by its name, and by what the recipe calls it where it was taken out
 */
export function describeByHand(document: IDocument, meant: IMeantPiece): ReadonlyArray<ICopyDifference> {
  const parts = readParts(document).get(meant.group.id)?.textdraws;

  return listHeldBy(document, meant).map(change => sayChange(change, part => parts?.get(part)?.name ?? part));
}

/**
 * @description
 * Check if a lock keeps what was changed by hand: a TextDraw that is locked stays as it is
 *
 * @param document - The document
 * @param group - The id of the group of what is ready-made
 * @param change - The change
 * @returns Whether it would still be there once it was put back
 */
export function isHeldByLock(document: IDocument, group: string, change: TCopyChanged): boolean {
  const { locked } = useDocumentStore.getState();

  return change.kind === ECopyChange.FIELD && locked.size > 0 && locked.has(readParts(document).get(group)?.textdraws.get(change.part)?.id ?? "");
}

/**
 * @description
 * List what was changed by hand on what is meant that is ready-made, as far as it can be put back
 *
 * @returns Each with its changes, those that have any
 */
export function listMeantByHand(): ReadonlyArray<readonly [meant: IMeantPiece, changes: ReadonlyArray<TCopyChanged>]> {
  const { state } = useDocumentStore.getState().history.present;

  return readMeantPieces()
    .map(meant => [meant, listHeldBy(state, meant).filter(change => !isHeldByLock(state, meant.group.id, change))] as const)
    .filter(([, changes]) => changes.length > 0);
}

/**
 * @description
 * Take back what was changed by hand on what is ready-made
 *
 * @param document - The document
 * @param changed - What it was changed on, each with the changes
 * @returns The document, which the store lays the rest of out anew
 */
export function withoutByHand(document: IDocument, changed: ReadonlyArray<readonly [meant: IMeantPiece, changes: ReadonlyArray<TCopyChanged>]>): IDocument {
  return changed.reduce((next, [{ group }, changes]) => putPieceBack(next, group.id, changes), document);
}
