import type { TNullable } from "@eoussama/core";
import type { IDocument, IMemberKey, TMember } from "@satd/model";

import { canGroup, EMemberKind, groupMembers, toMembers, ungroupMembers } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { carryOpen } from "../layers/fold.helper.ts";
import { LAYER_SCOPES, toGroupRowKey } from "../layers/rows.helper.ts";
import { nameGroup, toNewGroup } from "./name.helper.ts";
import { getSelectedUnits, selectUnits, toGroupUnit, toPicked, toTextDrawUnit, toUnitText } from "./unit.helper.ts";



/**
 * @description
 * List what is right in some groups, each group in it as one
 *
 * @param document - The document
 * @param ids - The ids of the groups
 * @returns The groups and the TextDraws, in the order they are drawn
 */
export function listInside(document: IDocument, ids: ReadonlyArray<string>): Array<IMemberKey> {
  const groups = new Set(ids);
  const toUnit = (member: TMember): IMemberKey => member.kind === EMemberKind.GROUP ? toGroupUnit(member.group.id) : toTextDrawUnit(member.textdraw.id);
  const find = (members: ReadonlyArray<TMember>): Array<IMemberKey> => members.flatMap(member => member.kind === EMemberKind.TEXTDRAW ? [] : [...groups.has(member.group.id) ? member.members.map(toUnit) : [], ...find(member.members)]);

  return find(toMembers(document));
}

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

  change("Group", document => groupMembers(document, picked, group), null, [], [group.id]);
}

/**
 * @description
 * Take the groups apart that are selected, as one step, and select what was right in them with what else is. Nothing moves, and the groups in them stay whole.
 */
export function ungroupSelection(): void {
  const { change, history, selectedGroups, selection } = useDocumentStore.getState();
  const inside = toPicked(listInside(history.present.state, selectedGroups));

  change("Ungroup", document => ungroupMembers(document, selectedGroups), null, selection, inside.groups);
}

/**
 * @description
 * Select what is right in the groups that are selected, in their place
 */
export function selectInside(): void {
  const { history, selectedGroups } = useDocumentStore.getState();

  selectUnits(listInside(history.present.state, selectedGroups));
}

/**
 * @description
 * Tell which group something is right in
 *
 * @param document - The document
 * @param unit - The group or the TextDraw
 * @returns The id of the group, or null when it is in none
 */
export function findAround(document: IDocument, unit: IMemberKey): TNullable<string> {
  const list: ReadonlyArray<{ readonly group: TNullable<string>; readonly id: string }> = unit.kind === EMemberKind.GROUP ? document.groups : document.textdraws;

  return list.find(({ id }) => id === unit.id)?.group ?? null;
}

/**
 * @description
 * Check if any of what is selected stands in a group
 *
 * @returns True if there is a group around it to go out to, false otherwise
 */
export function isSelectionInGroup(): boolean {
  const { groups } = useDocumentStore.getState().history.present.state;

  return groups.length > 0 && getSelectedUnits().some(unit => findAround(useDocumentStore.getState().history.present.state, unit) !== null);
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
  change("Rename", () => document, null, selection, selectedGroups.map(group => group === id ? renamed : group));
  track(follow(anchor), follow(active));
}
