import type { IDocument, ISettingPlace, TPieceSetting } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import { EMemberKind, EPieceValue, getSettingKind } from "@satd/model";
import { addSetting, isPiece, settleSettings } from "@satd/prefab";
import { PIECE_FIELDS } from "../consts/piece-fields.const.ts";



/**
 * @description
 * Tell where something that is set on what is ready-made takes a setting
 *
 * @param pieces - The groups of what is selected
 * @param key - What is set there
 * @returns The places, without those that can take none, as what is one of a few values cannot
 */
export function listPiecePlaces(pieces: ReadonlyArray<TPieceGroup>, key: TPieceSetting): ReadonlyArray<ISettingPlace> {
  return pieces.filter(group => getSettingKind(group, key) !== null).map(({ id }) => ({ kind: EMemberKind.GROUP, id, field: key }));
}

/**
 * @description
 * Give a prefab that is made of one thing that is ready-made and nothing else what is set on that as its settings, under the names that has: all of it a copy can have its own of.
 * They are there from the start, since a prefab of a button is one to be written on.
 *
 * @param document - The document of the prefab
 * @returns The document with them, which is the very one it was for a prefab of anything else
 */
export function offerPiece(document: IDocument): IDocument {
  const [group, ...others] = document.groups.filter(other => other.group === null);
  const isAlone = group !== undefined && others.length === 0 && isPiece(group) && document.textdraws.every(textdraw => textdraw.group !== null);

  return !isAlone
    ? document
    : PIECE_FIELDS[group.piece.kind].filter(({ setting }) => setting.kind !== EPieceValue.CHOICE).reduce((next, { setting, title }) => {
        const [added, id] = addSetting(next, listPiecePlaces([group], setting.key), title);

        return id === null ? next : settleSettings(next, added);
      }, document);
}
