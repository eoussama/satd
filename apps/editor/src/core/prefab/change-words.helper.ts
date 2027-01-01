import type { THandChange } from "@satd/prefab";

import type { ICopyDifference } from "../types/prefab.type.ts";

import { t } from "@satd/language";
import { ECopyChange } from "@satd/prefab";
import { OWN_FIELD_TITLES } from "../consts/prefab.const.ts";



/**
 * @description
 * Say one change in words that was made on a copy of a prefab, or by hand on something ready-made
 *
 * @param change - The change
 * @param readName - Tells what a part is called, by the id it has as one
 * @returns What it was made on and what about it, with what tells it from the others
 */
export function sayChange(change: THandChange, readName: (part: string) => string): ICopyDifference {
  const base = { change, key: JSON.stringify(change) };

  switch (change.kind) {
    case ECopyChange.FIELD:
      return { ...base, subject: readName(change.part), what: OWN_FIELD_TITLES[change.field] };

    case ECopyChange.WITHOUT:
      return { ...base, subject: readName(change.part), what: t("prefab.changeWords.takenOut") };

    case ECopyChange.ORDER:
      return { ...base, subject: "", what: t("prefab.orderOfWhatIsInIt") };

    case ECopyChange.SIZE:
      return { ...base, subject: "", what: t("prefab.changeWords.size") };
  }
}
