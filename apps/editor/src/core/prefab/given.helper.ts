import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, ISetting, ISettingValue } from "@satd/model";

import type { IMeantCopy } from "../types/prefab.type.ts";
import type { ISettingTarget } from "../types/setting-target.type.ts";

import { t } from "@satd/language";
import { ESettingField, getGiven, getNamedColor, isSameNamed, keepNamedColor, listGroupTextDraws, listTakers, withGiven } from "@satd/model";
import { ECopyChange } from "@satd/prefab";
import { getShared } from "../properties/mixed.helper.ts";
import { explainKept, putBackOn } from "./copies.helper.ts";
import { listPlaces } from "./setting.helper.ts";
import { getSettingNumber } from "./target.helper.ts";



/*
 * The settings of a prefab on copies of it. A copy has each as the prefab has it until it is given one of its own, and keeps that whatever the prefab has.
 */

/**
 * @description
 * Why nothing can be set on a copy all of which is locked
 */
export const LOCKED_REASON = t("prefab.itIsLocked");

/**
 * @description
 * Tell what a copy has for a setting of its prefab
 *
 * @param document - The document the copy is in, whose palettes say what a color is there
 * @param copy - What its group says
 * @param setting - The setting, as the prefab has it
 * @returns What it was given, or what the prefab has
 */
function readValue(document: Pick<IDocument, "palettes">, copy: ICopy, setting: ISetting): ISettingValue {
  const { id, named, value } = setting;

  return getGiven(copy, id) ?? { value: (named === undefined ? null : getNamedColor(document.palettes, named)) ?? value, named };
}

/**
 * @description
 * List the settings of the prefab several copies are of as they are changed on those, all together
 *
 * @param document - The document the copies are in
 * @param copies - The copies that are meant
 * @returns Each, in the order the prefab offers them. There are none unless all of each copy is meant, and all are of one prefab.
 */
export function listCopyTargets(document: IDocument, copies: ReadonlyArray<IMeantCopy>): ReadonlyArray<ISettingTarget> {
  const [first] = copies;

  if (first === undefined || copies.some(({ parts, prefab }) => parts !== null || prefab !== first.prefab)) {
    return [];
  }

  const { prefab } = first;
  const ids = new Set(copies.map(({ id }) => id));
  const takers = listTakers(prefab.document);

  return (prefab.document.settings ?? []).map((setting): ISettingTarget => {
    const values = copies.map(({ copy }) => readValue(document, copy, setting));
    const [{ named } = { named: undefined }] = values;

    return {
      setting,
      value: getShared(values, ({ value }) => value),
      named: named !== undefined && values.every(other => isSameNamed(other.named, named)) ? named : null,
      number: getSettingNumber(prefab.document, setting, takers),
      isGiven: copies.some(({ copy }) => getGiven(copy, setting.id) !== null),
      edit: toGiven => now => ({
        ...now,
        groups: now.groups.map((group) => {
          if (group.copy === undefined || !ids.has(group.id)) {
            return group;
          }

          const before = readValue(now, group.copy, setting);
          const given = toGiven(before);
          // What it follows comes from the prefab until it is given something, so nothing but this can tell that the number was changed by itself.
          const isLoose = given.named !== undefined && given.named === before.named && given.value !== before.value;

          return { ...group, copy: withGiven(group.copy, setting.id, isLoose ? { ...given, named: keepNamedColor(now.palettes, given.named, Number(given.value)) } : given) };
        }),
      }),
    };
  });
}

/**
 * @description
 * Tell why nothing can be set on copies: they are not as the prefab is now, or all of them are locked
 *
 * @param document - The document the copies are in
 * @param locked - The ids of the TextDraws that are locked
 * @param copies - The copies
 * @returns The reason, or null when it can
 */
export function explainUngiven(document: IDocument, locked: ReadonlySet<string>, copies: ReadonlyArray<IMeantCopy>): TNullable<string> {
  const isLocked = locked.size > 0 && listGroupTextDraws(document, copies.map(({ id }) => id)).every(id => locked.has(id));

  return copies.map(explainKept).find(reason => reason !== null) ?? (isLocked ? LOCKED_REASON : null);
}

/**
 * @description
 * Have copies take a setting from the prefab again, as one step
 *
 * @param copies - The copies
 * @param setting - The id of the setting
 */
export function takeBackGiven(copies: ReadonlyArray<IMeantCopy>, setting: string): void {
  const given = copies.filter(({ copy }) => getGiven(copy, setting) !== null);

  if (given.length > 0) {
    putBackOn(given.map(meant => [meant, [{ kind: ECopyChange.SETTING, setting }]] as const));
  }
}

/**
 * @description
 * Check if any of several copies was given something for a setting of its prefab
 *
 * @param copies - The copies
 * @returns True if one was, false otherwise
 */
export function hasGiven(copies: ReadonlyArray<IMeantCopy>): boolean {
  return copies.some(({ copy, parts, prefab }) => parts === null && prefab.document.settings?.some(({ id }) => getGiven(copy, id) !== null) === true);
}

/**
 * @description
 * Check if some parts of a copy, and not all of it, have something from what the copy was given for the settings of its prefab. That is no change on them, and is put back on the copy.
 *
 * @param meant - The copy, with the parts that are meant
 * @returns True if they have, false otherwise, as where all of the copy is meant
 */
export function takesGiven(meant: IMeantCopy): boolean {
  const { copy, parts, prefab: { document } } = meant;
  const places = document.textdraws.filter(({ id }) => parts?.has(id) === true).flatMap(textdraw => Object.values(ESettingField).flatMap(field => listPlaces(document, [textdraw], field)));
  const taken = listTakers(document).filter(({ field, id, kind }) => places.some(place => place.field === field && place.id === id && place.kind === kind));

  return taken.some(({ setting }) => getGiven(copy, setting) !== null);
}
