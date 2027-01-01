import type { TNullable } from "@eoussama/core";
import type { IDocument, IPiece, IPieceNumberSetting, TPieceKind, TPieceSetting, TPieceValue } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import type { TShared } from "../properties/mixed.helper.ts";
import type { INumberLimits } from "../types/number.type.ts";
import type { IPieceField } from "../types/piece-field.type.ts";

import { EPieceKind, EPieceSetting, EPieceText } from "@satd/model";
import { withPieceValue } from "@satd/piece";
import { isPiece } from "@satd/prefab";
import { tidy } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { PIECE_CHOICE_TITLES, PIECE_FIELDS } from "../consts/piece-fields.const.ts";
import { getShared, isMixed } from "../properties/mixed.helper.ts";
import { clampNumber } from "../properties/number.helper.ts";



/**
 * @description
 * Tell which of the settings of a kind a color is that is given to all of it: what is painted, and not what is written on it.
 * A gradient has two, and takes it as the one it starts from.
 *
 * @param kind - What it is
 * @returns The setting
 */
export function getMainColorKey(kind: TPieceKind): TPieceSetting {
  return kind === EPieceKind.GRADIENT ? EPieceSetting.FROM : EPieceSetting.COLOR;
}

/**
 * @description
 * Tells what something ready-made is to say of itself, by what it says now. One that is not to change is given back as it is.
 */
export type TPieceEdit = (piece: IPiece) => IPiece;

/**
 * @description
 * Change what things of a document say of themselves that are ready-made. The store lays them out anew by that.
 *
 * @param document - The document
 * @param ids - The ids of their groups. What of it is not ready-made is left as it is.
 * @param edit - Tells what each is to say
 * @returns The document, which is the same one when nothing changes
 */
export function editPieces(document: IDocument, ids: Iterable<string>, edit: TPieceEdit): IDocument {
  const meant = new Set(ids);
  let changed = false;

  const groups = document.groups.map((group) => {
    const piece = isPiece(group) && meant.has(group.id) ? edit(group.piece) : group.piece;

    if (piece === undefined || piece === group.piece) {
      return group;
    }

    changed = true;

    return { ...group, piece };
  });

  return changed ? { ...document, groups } : document;
}

/**
 * @description
 * Make the change that sets something ready-made to another value
 *
 * @param toKey - Tells which setting of it is meant. One it does not have is left.
 * @param toValue - Tells what it is set to, by what it is set to now
 * @returns The change
 */
export function toValueEdit(toKey: (piece: IPiece) => TPieceSetting, toValue: (value: TPieceValue) => TPieceValue): TPieceEdit {
  return (piece) => {
    const key = toKey(piece);
    const before = piece.values[key];
    const after = before === undefined ? undefined : toValue(before);

    return after === undefined || Object.is(after, before) ? piece : { ...piece, values: withPieceValue(piece, key, after) };
  };
}

/**
 * @description
 * Set everything ready-made that is selected to another value, as one step that one undo takes back
 *
 * @param field - The setting
 * @param toValue - Tells what each is set to, by what it is set to now
 * @param mergeKey - What tells the changes apart that belong to one step, such as what is typed in one stay in a field. Every change is a step of its own unless given.
 */
export function changePieces(field: Pick<IPieceField, "action" | "setting">, toValue: (value: TPieceValue) => TPieceValue, mergeKey: TNullable<string> = null): void {
  const { change, selectedGroups } = useDocumentStore.getState();

  change(field.action, document => editPieces(document, selectedGroups, toValueEdit(() => field.setting.key, toValue)), mergeKey);
}

/**
 * @description
 * Move a gesture on a setting of everything ready-made that is selected on: each is changed from what it was set to when the gesture began
 *
 * @param field - The setting
 * @param toValue - Tells what each is set to, by what it was set to then
 */
export function updatePieces(field: Pick<IPieceField, "setting">, toValue: (value: TPieceValue) => TPieceValue): void {
  const { selectedGroups, updateGesture } = useDocumentStore.getState();

  updateGesture(document => editPieces(document, selectedGroups, toValueEdit(() => field.setting.key, toValue)));
}

/**
 * @description
 * Read what several things that are ready-made are set to
 *
 * @param pieces - Their groups
 * @param key - The setting
 * @returns The value they share, or the mark that they do not share one
 */
export function getSharedValue(pieces: ReadonlyArray<TPieceGroup>, key: TPieceSetting): TShared<TPieceValue> {
  return getShared(pieces, ({ piece }) => piece.values[key] ?? "");
}

/**
 * @description
 * Read a number several things that are ready-made are set to: a size, or a color
 *
 * @param pieces - Their groups
 * @param key - The setting
 * @returns The number they share, or the mark that they do not share one
 */
export function getSharedNumber(pieces: ReadonlyArray<TPieceGroup>, key: TPieceSetting): TShared<number> {
  const value = getSharedValue(pieces, key);

  return isMixed(value) ? value : Number(value);
}

/**
 * @description
 * List what can be set on several things of one kind that are ready-made. Of a ring its own text is left out where not each of them says one,
 * and the color of the text where none of them says anything.
 *
 * @param pieces - Their groups
 * @returns The settings, in the order they are offered. There are none where the things are of several kinds.
 */
export function listPieceFields(pieces: ReadonlyArray<TPieceGroup>): ReadonlyArray<IPieceField> {
  const kind = getShared(pieces, ({ piece }) => piece.kind);

  if (isMixed(kind)) {
    return [];
  }

  const said = pieces.map(({ piece }) => piece.values[EPieceSetting.TEXT_KIND]);

  return PIECE_FIELDS[kind].filter(({ setting }) => {
    switch (setting.key) {
      case EPieceSetting.TEXT:
        return said.every(text => text === undefined || text === EPieceText.OWN);

      case EPieceSetting.TEXT_COLOR:
        return said.some(text => text !== EPieceText.NONE);

      default:
        return true;
    }
  });
}

/**
 * @description
 * Tell what the number of a setting is kept within
 *
 * @param setting - The setting
 * @returns The limits
 */
export function getPieceLimits(setting: IPieceNumberSetting): Required<INumberLimits> {
  const { isWhole, least, most } = setting;

  return { min: least, max: most, integer: isWhole };
}

/**
 * @description
 * Make the change that adds to a number something ready-made is set to, within its limits, so that three steps of 0.1 make 0.3
 *
 * @param setting - The setting
 * @param delta - What to add
 * @returns The change
 */
export function toStepped(setting: IPieceNumberSetting, delta: number): (value: TPieceValue) => TPieceValue {
  return value => typeof value === "number" ? clampNumber(tidy(value + delta, value, delta), getPieceLimits(setting)) : value;
}

/**
 * @description
 * Tell what a value is called that a setting has a few of
 *
 * @param value - The value
 * @returns The word, or the number as it is
 */
export function getChoiceTitle(value: TPieceValue): string {
  return PIECE_CHOICE_TITLES.get(value) ?? String(value);
}
