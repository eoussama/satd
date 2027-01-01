import type { TNullable } from "@eoussama/core";
import type { IDocument, INamedColor, ISetting, ISettingTaker, ISettingValue, TPieceSetting } from "@satd/model";

import type { IColorFollowing } from "../types/palette.type.ts";
import type { IColorGoal } from "../types/sample.type.ts";
import type { ISettingNumber, ISettingTarget } from "../types/setting-target.type.ts";

import { t } from "@satd/language";
import { clampSetting, EMemberKind, EPieceValue, findPieceSetting, getSettingLimits, listTakers } from "@satd/model";
import { tidy } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { PIECE_FIELDS } from "../consts/piece-fields.const.ts";
import { clampNumber } from "../properties/number.helper.ts";
import { toGivenColor } from "../sample/give.helper.ts";



/*
 * A setting of a prefab as a field changes it, be it in the prefab itself or on copies of it. Both are a change of what the document says of the setting alone:
 * the store gives everything that takes it the value, in the prefab and in each copy.
 */

/**
 * @description
 * Tell what the step is called that gives a setting another value
 *
 * @param setting - The setting
 * @returns The name of the step
 */
export function toSettingLabel(setting: Pick<ISetting, "name">): string {
  return t("common.changeName", { name: setting.name });
}

/**
 * @description
 * Tell how a setting that is a number is shown and changed, which goes by what takes it: how full a bar is is a percent
 *
 * @param document - The document of the prefab
 * @param setting - The setting
 * @param takers - Everything in there that takes a setting, which is looked for unless given
 * @returns What its field has to know
 */
export function getSettingNumber(document: IDocument, setting: Pick<ISetting, "id">, takers: ReadonlyArray<ISettingTaker> = listTakers(document)): ISettingNumber {
  const own = takers.filter(taker => taker.setting === setting.id && taker.kind === EMemberKind.GROUP);
  const fields = own.flatMap(({ field, id }) => {
    const kind = document.groups.find(group => group.id === id)?.piece?.kind;
    const info = kind === undefined ? null : findPieceSetting(kind, field as TPieceSetting);

    return kind === undefined || info?.kind !== EPieceValue.NUMBER ? [] : [{ label: PIECE_FIELDS[kind].find(({ setting: { key } }) => key === field)?.label ?? "", step: info.step }];
  });
  const { isWhole, max, min } = getSettingLimits(document, own);
  const labels = new Set(fields.map(({ label }) => label));

  return { label: labels.size === 1 ? fields[0]?.label ?? "" : "", step: isWhole ? 1 : Math.min(...fields.map(({ step }) => step), 1), min, max, integer: isWhole };
}

/**
 * @description
 * Change a setting where it is meant, as one step that one undo takes back
 *
 * @param target - Where it is meant
 * @param toGiven - Tells what it is given, by what it has
 * @param mergeKey - What tells the changes apart that belong to one step, such as what is typed in one stay in a field. Every change is a step of its own unless given.
 * @param label - What the step is called, which is as any change of it unless given
 */
export function changeTarget(target: ISettingTarget, toGiven: (now: ISettingValue) => ISettingValue, mergeKey: TNullable<string> = null, label: string = toSettingLabel(target.setting)): void {
  useDocumentStore.getState().change(label, target.edit(toGiven), mergeKey);
}

/**
 * @description
 * Move a gesture on a setting on: it is changed from what it was when the gesture began
 *
 * @param target - Where it is meant
 * @param toGiven - Tells what it is given, by what it had then
 */
export function updateTarget(target: ISettingTarget, toGiven: (now: ISettingValue) => ISettingValue): void {
  useDocumentStore.getState().updateGesture(target.edit(toGiven));
}

/**
 * @description
 * Make the change that gives a setting a value. What its color follows is left for the store of the document to tell: a color of another alpha alone goes on following it.
 *
 * @param value - The value
 * @returns The change
 */
export function toValue(value: ISettingValue["value"]): (now: ISettingValue) => ISettingValue {
  return ({ named }) => ({ value, named });
}

/**
 * @description
 * Make the change that adds to a setting that is a number, within what it can be
 *
 * @param number - How it is changed
 * @param delta - What to add
 * @returns The change
 */
export function toStepped(number: ISettingNumber, delta: number): (now: ISettingValue) => ISettingValue {
  const { integer, max, min } = number;

  return now => typeof now.value === "number" ? { ...now, value: clampSetting(clampNumber(tidy(now.value + delta, now.value, delta), number), { min, max, isWhole: integer }) } : now;
}

/**
 * @description
 * Tell what a setting that is a color has to do with palettes, for the field it is changed in
 *
 * @param target - Where it is meant
 * @returns What it follows, and what has it follow another one
 */
export function toTargetFollowing(target: ISettingTarget): IColorFollowing {
  const toFollow = (named: TNullable<INamedColor>) => ({ value }: ISettingValue): ISettingValue => ({ value, named: named ?? undefined });

  return {
    named: target.named,
    follow: (named, label) => changeTarget(target, toFollow(named), null, label),
    followNew: (named, make) => make(target.edit(toFollow(named))),
  };
}

/**
 * @description
 * Have a color taken from the canvas for a setting
 *
 * @param target - Where it is meant
 * @param back - What has the keys again once a color was taken, or none is
 * @returns What a click takes it for
 */
export function toTargetGoal(target: ISettingTarget, back: IColorGoal["back"]): IColorGoal {
  return {
    hint: t("prefab.clickToTakeAColorForName", { name: target.setting.name }),
    give: taken => changeTarget(target, ({ named, value }) => ({ value: toGivenColor(taken, Number(value)), named: taken.named ?? named })),
    back,
  };
}
