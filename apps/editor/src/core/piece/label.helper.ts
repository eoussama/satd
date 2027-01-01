import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import { EPieceSetting, EPieceValue, isTextFont, listGroupTextDraws, readHolders } from "@satd/model";
import { readPartSettings } from "@satd/piece";
import { isPiece } from "@satd/prefab";
import { listPieceFields } from "./value.helper.ts";



/**
 * @description
 * Check if something ready-made says a text of its own, which has a field in the properties: the words of a button, or the title of a window. A ring that says how full it is has none.
 *
 * @param piece - Its group
 * @returns True if it does, false otherwise
 */
export function hasOwnText(piece: TPieceGroup): boolean {
  return listPieceFields([piece]).some(({ setting }) => setting.kind === EPieceValue.TEXT);
}

/**
 * @description
 * Find the TextDraw that says the text of something ready-made: the words of a button, the title of a window, or what stands in the middle of a ring
 *
 * @param document - The document
 * @param group - Its group
 * @returns The TextDraw, or null where it has none
 */
export function findPieceLabel(document: Pick<IDocument, "groups" | "textdraws">, group: TPieceGroup): TNullable<ITextDraw> {
  const settings = readPartSettings(group.piece);
  const holders = readHolders(document.groups);

  return document.textdraws.find(({ font, group: holder, part }) => part !== undefined && holder !== null && isTextFont(font)
    && settings.get(part)?.text === EPieceSetting.TEXT && holders.get(holder) === group.id) ?? null;
}

/**
 * @description
 * Find the words of something ready-made that are on top at a place, of all that stands in its group
 *
 * @param document - The document
 * @param id - The id of the group
 * @param stack - The ids of the TextDraws at the place, from the one on top down
 * @returns The TextDraw that says its text, or null where something else of it is on top, and for a group that is nothing ready-made
 */
export function findLabelAt(document: Pick<IDocument, "groups" | "textdraws">, id: string, stack: ReadonlyArray<string>): TNullable<ITextDraw> {
  const group = document.groups.filter(isPiece).find(other => other.id === id);
  const label = group === undefined ? null : findPieceLabel(document, group);
  const inside = label === null ? [] : listGroupTextDraws(document, [id]);

  return label !== null && stack.find(textdraw => inside.includes(textdraw)) === label.id ? label : null;
}
