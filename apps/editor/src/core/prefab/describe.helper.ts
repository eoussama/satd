import type { IDocument } from "@satd/model";
import type { TCopyChanged } from "@satd/prefab";

import type { ICopyDifference, IMeantCopy } from "../types/prefab.type.ts";

import { ECopyChange, readParts } from "@satd/prefab";
import { OWN_FIELD_TITLES } from "../consts/prefab.const.ts";
import { getGroupTitle } from "../group/name.helper.ts";
import { listMeantChanges } from "./copies.helper.ts";



/**
 * @description
 * Say in words what was changed on a copy of a prefab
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
   * @returns The name
   */
  const readName = (part: string): string => {
    const group = prefab.document.groups.find(other => other.id === part);

    return group === undefined ? prefab.document.textdraws.find(textdraw => textdraw.id === part)?.name ?? "Something" : getGroupTitle(group);
  };

  /**
   * @description
   * Say one change in words
   *
   * @param change - The change
   * @returns What it was changed on, and what about it
   */
  const say = (change: TCopyChanged): Pick<ICopyDifference, "subject" | "what"> => {
    switch (change.kind) {
      case ECopyChange.FIELD:
        return { subject: parts?.get(change.part)?.name ?? readName(change.part), what: OWN_FIELD_TITLES[change.field] };

      case ECopyChange.WITHOUT:
        return { subject: readName(change.part), what: "Taken out" };

      case ECopyChange.ORDER:
        return { subject: "", what: "Order of what is in it" };

      case ECopyChange.SIZE:
        return { subject: "", what: "Size" };
    }
  };

  return listMeantChanges(document, meant).map(change => ({ ...say(change), change, key: JSON.stringify(change) }));
}
