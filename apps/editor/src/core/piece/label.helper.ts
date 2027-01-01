import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import { EPieceSetting, EPieceValue, isTextFont, readHolders } from "@satd/model";
import { readPartSettings } from "@satd/piece";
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
