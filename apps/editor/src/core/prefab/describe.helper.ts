import type { IDocument } from "@satd/model";

import type { ICopyDifference, IMeantCopy } from "../types/prefab.type.ts";

import { ECopyChange, readParts } from "@satd/prefab";
import { getGroupTitle } from "../group/name.helper.ts";
import { sayChange } from "./change-words.helper.ts";
import { listMeantChanges } from "./copies.helper.ts";



/**
 * @description
 * Say in words what was changed by hand on a copy of a prefab. What it was given for the settings of the prefab is none of that.
 *
 * @param document - The document
 * @param meant - The copy, with the parts of it that are meant
 * @returns What was changed on each part, by its name in the document, and what was taken out by the name it has in the prefab
 */
export function describeChanges(document: IDocument, meant: IMeantCopy): ReadonlyArray<ICopyDifference> {
  const { id, prefab } = meant;
  const parts = readParts(document).get(id)?.textdraws;

  /**
   * @description
   * Tell what something is called in the prefab that is not in the copy
   *
   * @param part - The id it has there
   * @returns The name, or the id of a part the prefab itself has not, as a corner that is round on the copy alone
   */
  const readName = (part: string): string => {
    const group = prefab.document.groups.find(other => other.id === part);

    return group === undefined ? prefab.document.textdraws.find(textdraw => textdraw.id === part)?.name ?? part : getGroupTitle(group);
  };

  // One that is there goes by the name it has here, and one that was taken out by that of the original.
  return listMeantChanges(document, meant).filter(change => change.kind !== ECopyChange.SETTING).map(change => sayChange(change, part => (change.kind === ECopyChange.FIELD ? parts?.get(part)?.name : undefined) ?? readName(part)));
}
