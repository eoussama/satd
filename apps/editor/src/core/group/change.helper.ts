import type { TNullable } from "@eoussama/core";

import { t } from "@satd/language";
import { canGroup, EMemberKind, groupMembers, ungroupMembers } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { carryOpen } from "../layers/fold.helper.ts";
import { LAYER_SCOPES, toGroupRowKey } from "../layers/rows.helper.ts";
import { unfollow } from "../prefab/copies.helper.ts";
import { findAround, listInside } from "./inside.helper.ts";
import { nameGroup, toNewGroup } from "./name.helper.ts";
import { getSelectedUnits, selectUnits, toGroupUnit, toPicked, toUnitText } from "./unit.helper.ts";



/**
 * @description
 * Check if what is selected can be held together in a new group
 *
 * @returns True if something is selected and groups do not come to stand deeper in one another than they can
 */
export function canGroupSelection(): boolean {
  const units = getSelectedUnits();

  return units.length > 0 && canGroup(useDocumentStore.getState().history.present.state, toPicked(units));
}

/**
 * @description
 * Hold what is selected together in a new group, as one step, and select the group. It stands where the topmost of it stood, a group that is selected goes in as one,
 * and its name is the next one that is free.
 */
export function groupSelection(): void {
  const { change, history } = useDocumentStore.getState();
  const group = toNewGroup(history.present.state);
  const picked = toPicked(getSelectedUnits());

  change(t("group.change.group"), document => groupMembers(document, picked, group), null, [], [group.id]);
}

/**
 * @description
 * Take the groups apart that are selected, as one step, and select what was right in them with what else is. Nothing moves, and the groups in them stay whole.
 * What is ready-made in the prefab one is a copy of is that by itself from then on.
 */
export function ungroupSelection(): void {
  const { change, history, selectedGroups, selection } = useDocumentStore.getState();
  const inside = toPicked(listInside(history.present.state, selectedGroups));

  change(t("group.change.ungroup"), document => ungroupMembers(unfollow(document, selectedGroups), selectedGroups), null, selection, inside.groups);
}

/**
 * @description
 * Select what is right in each group that is selected, in its place. A TextDraw that is selected beside them has nothing in it and stays selected,
 * as one that is in no group does on the way out.
 */
export function selectInside(): void {
  const { state } = useDocumentStore.getState().history.present;

  selectUnits(getSelectedUnits().flatMap(unit => unit.kind === EMemberKind.GROUP ? listInside(state, [unit.id]) : [unit]));
}

/**
 * @description
 * Check if any of what is selected stands in a group
 *
 * @returns True if there is a group around it to go out to, false otherwise
 */
export function isSelectionInGroup(): boolean {
  const { state } = useDocumentStore.getState().history.present;

  return state.groups.length > 0 && getSelectedUnits().some(unit => findAround(state, unit) !== null);
}

/**
 * @description
 * Select the group around each thing that is selected, in its place. What is in none stays selected, so that going out again and again ends outside of every group.
 */
export function selectAround(): void {
  const { state } = useDocumentStore.getState().history.present;

  const around = getSelectedUnits().map((unit) => {
    const group = findAround(state, unit);

    return group === null ? unit : toGroupUnit(group);
  });

  selectUnits([...new Map(around.map(unit => [toUnitText(unit), unit])).values()]);
}

/**
 * @description
 * Give a group of the document another name, as one step. Whatever goes by its id goes on with it: it stays selected, and open or closed in the list of layers,
 * which stays on its row. A name that is none changes nothing.
 *
 * @param id - The id of the group
 * @param name - The new name, whose spaces around it do not count
 */
export function giveGroupName(id: string, name: string): void {
  const { change, history, selectedGroups, selection } = useDocumentStore.getState();
  const { active, anchor, track } = useLayersStore.getState();
  const [document, renamed] = nameGroup(history.present.state, id, name);
  const keys = new Map(LAYER_SCOPES.map(scope => [toGroupRowKey(scope, id), toGroupRowKey(scope, renamed)]));
  const follow = (key: TNullable<string>): TNullable<string> => key === null ? null : keys.get(key) ?? key;

  carryOpen(new Map([[id, renamed]]));
  change(t("group.change.rename"), () => document, null, selection, selectedGroups.map(group => group === id ? renamed : group));
  track(follow(anchor), follow(active));
}
