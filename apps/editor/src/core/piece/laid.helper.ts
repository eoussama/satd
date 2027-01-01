import type { IDocument, IPieceColorSetting, ITextDraw, TOwnField } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import { EColorField, EPieceValue, readHolders } from "@satd/model";
import { isPiece } from "@satd/prefab";
import { listPieceFields } from "./value.helper.ts";



/*
 * What is ready-made is one thing to whoever asks for the colors of a document: it has those it is set to, each once, and not one for each of its parts,
 * which have them from there, nor those that are worked out of two, as the strips of a gradient have. A color that was given to a part by hand is that part's.
 */

/**
 * @description
 * Make what tells of a TextDraw whether something about it is only what the ready-made thing it is a part of is set to, or what such a part has anyway
 *
 * @param document - The document
 * @returns Tells it of a TextDraw of the document and one of its fields. It is told of none that is no part of anything ready-made, or was changed there by hand.
 */
export function createLaid(document: Pick<IDocument, "groups">): (textdraw: ITextDraw, field: TOwnField) => boolean {
  const pieces = new Set(document.groups.filter(isPiece).map(({ id }) => id));

  if (pieces.size === 0) {
    return () => false;
  }

  const holders = readHolders(document.groups);

  return ({ group, own, part }, field) => part !== undefined && group !== null && pieces.has(holders.get(group) ?? "") && own?.includes(field) !== true;
}

/**
 * @description
 * List the colors something ready-made is set to that there is something to see of: not that of a text it does not have
 *
 * @param group - Its group
 * @returns Each, with the setting it is
 */
export function listSetColors(group: TPieceGroup): ReadonlyArray<readonly [setting: IPieceColorSetting, color: number]> {
  return listPieceFields([group]).flatMap(({ setting }) => setting.kind === EPieceValue.COLOR ? [[setting, Number(group.piece.values[setting.key])] as const] : []);
}

/**
 * @description
 * List the colors of a document in the order they are in it, whether anything of them shows or not. What is ready-made has those it is set to, where the first of its parts is.
 *
 * @param document - The document
 * @returns The colors, each as often as it is there
 */
export function listOwnColors(document: IDocument): ReadonlyArray<number> {
  const isLaid = createLaid(document);
  const pieces = new Map(document.groups.filter(isPiece).map(group => [group.id, group]));
  const holders = pieces.size === 0 ? new Map<string, string>() : readHolders(document.groups);

  return document.textdraws.flatMap((textdraw) => {
    const holder = textdraw.part === undefined ? undefined : pieces.get(holders.get(textdraw.group ?? "") ?? "");

    pieces.delete(holder?.id ?? "");

    return [
      ...holder === undefined ? [] : listSetColors(holder).map(([, color]) => color),
      ...Object.values(EColorField).filter(field => !isLaid(textdraw, field)).map(field => textdraw[field]),
    ];
  });
}
