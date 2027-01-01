import type { IGroup } from "@satd/model";

import { t } from "@satd/language";
import { getGroupPreview } from "../layers/preview.helper.ts";
import { findPrefab } from "./follow.helper.ts";



/**
 * @description
 * Say what a group is to whoever is read to: a group, or a copy of a prefab, with how much is in it
 *
 * @param group - The group
 * @param count - How many TextDraws are in it
 * @returns What it is, such as "group of 3 TextDraws"
 */
export function sayGroup(group: Pick<IGroup, "copy">, count: number): string {
  const prefab = findPrefab(group.copy);

  return prefab === null ? t("prefab.say.groupOfGrouppreview", { groupPreview: getGroupPreview(count) }) : t("prefab.copyOfThePrefabNameGrouppreview", { name: prefab.document.name, groupPreview: getGroupPreview(count) });
}
