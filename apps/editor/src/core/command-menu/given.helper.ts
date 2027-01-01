import type { TNullable } from "@eoussama/core";
import type { INamedColor, ISettingValue } from "@satd/model";

import type { IMenuColor, IMenuNumbers, IMenuText, TMenuControl } from "../types/menu.type.ts";
import type { ISettingTarget } from "../types/setting-target.type.ts";

import { t } from "@satd/language";
import { EPieceValue } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { readCopies } from "../prefab/copies.helper.ts";
import { explainUngiven, listCopyTargets } from "../prefab/given.helper.ts";
import { hasSettings, listOwnTargets } from "../prefab/setting.helper.ts";
import { changeTarget, toSettingLabel, toValue, updateTarget } from "../prefab/target.helper.ts";
import { isMixed } from "../properties/mixed.helper.ts";
import { clampNumber } from "../properties/number.helper.ts";
import { toDocumentTrial } from "./trial.helper.ts";



/*
 * The settings of a prefab in the command menu, each found by the name somebody gave it: on the tab of the prefab, and for the copies that are selected.
 */

/**
 * @description
 * What every control of a setting has
 */
type TSettingBase = Pick<TMenuControl, "group" | "id" | "place" | "problem" | "title" | "trial" | "words">;

/**
 * @description
 * Make the control of a setting
 *
 * @param base - What every control has
 * @param target - The setting, where it is changed
 * @returns The control
 */
function toControl(base: TSettingBase, target: ISettingTarget): TMenuControl {
  const { named, number, setting, value } = target;
  const shared = isMixed(value) ? null : value;

  switch (setting.kind) {
    case EPieceValue.COLOR: {
      const toFollow = (next: INamedColor) => (now: ISettingValue): ISettingValue => ({ value: now.value, named: next });

      return {
        ...base,
        kind: EMenuControl.COLOR,
        read: () => shared === null ? null : Number(shared),
        write: color => changeTarget(target, toValue(color)),
        show: color => updateTarget(target, toValue(color)),
        following: {
          read: () => named,
          write: next => changeTarget(target, toFollow(next)),
          show: next => updateTarget(target, toFollow(next)),
        },
      } satisfies IMenuColor;
    }

    case EPieceValue.TEXT:
      return {
        ...base,
        kind: EMenuControl.TEXT,
        read: () => shared === null ? null : String(shared),
        write: text => changeTarget(target, toValue(text)),
        show: text => updateTarget(target, toValue(text)),
      } satisfies IMenuText;

    case EPieceValue.NUMBER: {
      const toTyped = (values: ReadonlyArray<number>) => (now: ISettingValue): ISettingValue => values[0] === undefined ? now : { value: clampNumber(values[0], number), named: undefined };

      return {
        ...base,
        kind: EMenuControl.NUMBERS,
        example: String(setting.value),
        parts: [{ label: t("commandMenu.given.theNumber"), limits: number }],
        read: () => [shared === null ? null : Number(shared)],
        write: values => changeTarget(target, toTyped(values)),
        show: values => updateTarget(target, toTyped(values)),
      } satisfies IMenuNumbers;
    }
  }
}

/**
 * @description
 * Make the controls of some settings
 *
 * @param prefab - The id of the prefab they are of, as another prefab can have one of the same name
 * @param place - Where in the editor they are
 * @param targets - The settings, where they are changed
 * @param problem - Why none of them can be set now, or null when they can
 * @returns The controls
 */
function toControls(prefab: string, place: string, targets: ReadonlyArray<ISettingTarget>, problem: TNullable<string>): ReadonlyArray<TMenuControl> {
  return targets.map(target => toControl({
    id: `setting:${prefab}:${target.setting.id}`,
    group: EMenuGroup.PROPERTIES,
    place,
    title: target.setting.name,
    words: t("commandMenu.settingPrefabParameterVariable"),
    problem: () => problem,
    trial: toDocumentTrial(toSettingLabel(target.setting)),
  }, target));
}

/**
 * @description
 * List what sets the settings of prefabs: those of the one that is on its tab, and those of the copies that are selected
 *
 * @returns The controls, in the order the properties have them
 */
export function listSettingControls(): ReadonlyArray<TMenuControl> {
  const { history, locked, selectedGroups, selection } = useDocumentStore.getState();
  const kept = history.gesture?.origin ?? history;
  const { state } = kept.present;
  const copies = readCopies({ history: kept, selectedGroups, selection });
  const [first] = copies;

  return [
    ...hasSettings() ? toControls(useProjectStore.getState().id, t("commandMenu.settingsOfThisPrefab"), listOwnTargets(state), null) : [],
    ...first === undefined ? [] : toControls(first.prefab.id, t("commandMenu.given.copyOfName", { name: first.prefab.document.name }), listCopyTargets(state, copies), explainUngiven(state, locked, copies)),
  ];
}
