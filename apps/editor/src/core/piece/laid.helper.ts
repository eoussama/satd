import type { IDocument, IPieceColorSetting, ISetting, ITextDraw, TOwnField } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import { EColorField, EPieceValue, readHolders } from "@satd/model";
import { isPiece } from "@satd/prefab";
import { listPieceFields } from "./value.helper.ts";



/*
 * What is ready-made is one thing to whoever asks for the colors of a document: it has those it is set to, each once, and not one for each of its parts,
 * which have them from there, nor those that are worked out of two, as the strips of a gradient have. A color that was given to a part by hand is that part's.
 * So is a setting of a prefab one color, and not one for everything that takes it.
 */

/**
 * @description
 * Make what tells of a TextDraw whether something about it is only what the ready-made thing it is a part of is set to, or what such a part has anyway,
 * or what a setting of the prefab is that it takes
 *
 * @param document - The document
 * @returns Tells it of a TextDraw of the document and one of its fields. It is told of none that takes no setting there, and is no part of anything ready-made or was changed there by hand.
 */
export function createLaid(document: Pick<IDocument, "groups">): (textdraw: ITextDraw, field: TOwnField) => boolean {
  const pieces = new Set(document.groups.filter(isPiece).map(({ id }) => id));
  const holders = pieces.size === 0 ? new Map<string, string>() : readHolders(document.groups);

  /**
   * @description
   * Check if a TextDraw has something from what it is a part of
   *
   * @param textdraw - The TextDraw
   * @param textdraw.part
   * @param textdraw.own
   * @param textdraw.group
   * @param field - Which of its fields
   * @returns True if it has, false otherwise
   */
  const isOfPiece = ({ group, own, part }: ITextDraw, field: TOwnField): boolean => part !== undefined && group !== null && pieces.has(holders.get(group) ?? "") && own?.includes(field) !== true;

  return (textdraw, field) => (textdraw.settings as Partial<Record<TOwnField, string>> | undefined)?.[field] !== undefined || isOfPiece(textdraw, field);
}

/**
 * @description
 * List the colors something ready-made is set to that there is something to see of: not that of a text it does not have, nor one that it has from a setting of the prefab
 *
 * @param group - Its group
 * @returns Each, with the setting it is
 */
export function listSetColors(group: TPieceGroup): ReadonlyArray<readonly [setting: IPieceColorSetting, color: number]> {
  return listPieceFields([group]).flatMap(({ setting }) => setting.kind === EPieceValue.COLOR && group.piece.settings?.[setting.key] === undefined ? [[setting, Number(group.piece.values[setting.key])] as const] : []);
}

/**
 * @description
 * List the settings of a prefab that are colors
 *
 * @param document - The document
 * @returns Each. There are none in a project that is no prefab.
 */
export function listColorSettings(document: Pick<IDocument, "settings">): ReadonlyArray<ISetting & { readonly value: number }> {
  return document.settings?.filter((setting): setting is ISetting & { readonly value: number } => setting.kind === EPieceValue.COLOR) ?? [];
}

/**
 * @description
 * List the colors of a document in the order they are in it, whether anything of them shows or not. What is ready-made has those it is set to, where the first of its parts is,
 * and the settings of a prefab come before everything that takes them.
 *
 * @param document - The document
 * @returns The colors, each as often as it is there
 */
export function listOwnColors(document: IDocument): ReadonlyArray<number> {
  const isLaid = createLaid(document);
  const pieces = new Map(document.groups.filter(isPiece).map(group => [group.id, group]));
  const holders = pieces.size === 0 ? new Map<string, string>() : readHolders(document.groups);

  const own = document.textdraws.flatMap((textdraw) => {
    const holder = textdraw.part === undefined ? undefined : pieces.get(holders.get(textdraw.group ?? "") ?? "");

    pieces.delete(holder?.id ?? "");

    return [
      ...holder === undefined ? [] : listSetColors(holder).map(([, color]) => color),
      ...Object.values(EColorField).filter(field => !isLaid(textdraw, field)).map(field => textdraw[field]),
    ];
  });

  return [...listColorSettings(document).map(({ value }) => value), ...own];
}
