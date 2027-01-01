import type { TNullable } from "@eoussama/core";
import type { ICopyText, IKnownPrefab } from "../types/prefab.type.ts";

import { EMemberKind, EPieceSetting, ESettingField, isTextFont, listGroupTextDraws, listTakers, readHolders } from "@satd/model";
import { isPiece } from "@satd/prefab";
import { useDocumentStore } from "../../state/document.state.ts";
import { findPieceLabel, hasOwnText } from "../piece/label.helper.ts";
import { readCopies } from "./copies.helper.ts";



/**
 * @description
 * Find the setting that a TextDraw of a prefab has its text from, by itself or by what is ready-made that it says the text of
 *
 * @param prefab - The prefab
 * @param part - The id of the TextDraw there
 * @returns The id of the setting, or null where it takes none
 */
function findTextSetting(prefab: IKnownPrefab, part: string): TNullable<string> {
  const { document } = prefab;

  return listTakers(document).find(({ field, id, kind }) => {
    if (kind === EMemberKind.TEXTDRAW) {
      return id === part && field === ESettingField.TEXT;
    }

    const piece = field === EPieceSetting.TEXT ? document.groups.filter(isPiece).find(group => group.id === id) : undefined;

    // A ring that says how full it is does not say the text it has.
    return piece !== undefined && hasOwnText(piece) && findPieceLabel(document, piece)?.id === part;
  })?.setting ?? null;
}

/**
 * @description
 * Find the text that is on top at a place of a copy of a prefab that is selected alone, as one, where the prefab has a setting for that text
 *
 * @param stack - The ids of the TextDraws at the place, from the one on top down
 * @returns What of the copy says it, or null where something else of it is on top, and where anything but a copy is selected
 */
export function findCopyTextAt(stack: ReadonlyArray<string>): TNullable<ICopyText> {
  const { state } = useDocumentStore.getState().history.present;
  const [meant, ...others] = readCopies();

  if (meant === undefined || meant.parts !== null || others.length > 0) {
    return null;
  }

  const inside = new Set(listGroupTextDraws(state, [meant.id]));
  const top = stack.find(id => inside.has(id));
  const textdraw = state.textdraws.find(({ id }) => id === top);
  // What stands in a copy within this one takes the settings of that one's prefab.
  const isPart = textdraw?.part !== undefined && textdraw.group !== null && isTextFont(textdraw.font) && readHolders(state.groups).get(textdraw.group) === meant.id;
  const setting = isPart ? findTextSetting(meant.prefab, textdraw.part ?? "") : null;

  return textdraw === undefined || setting === null ? null : { meant, textdraw, setting };
}
