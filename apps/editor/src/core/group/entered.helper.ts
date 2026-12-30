import type { TNullable } from "@eoussama/core";
import type { IDocument, IMemberKey } from "@satd/model";

import { getGroupDepth, listGroupsAround, MAX_GROUP_DEPTH } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { findAround } from "./inside.helper.ts";
import { getSelectedUnits } from "./unit.helper.ts";



/**
 * @description
 * Find the group that was gone into: the innermost one that everything that is selected stands in. A group that is selected as one was not gone into itself.
 *
 * @param document - The document
 * @param units - What is selected
 * @returns The id of the group, or null when nothing is selected, or something that is in no group with the rest
 */
export function findEntered(document: IDocument, units: ReadonlyArray<IMemberKey>): TNullable<string> {
  const [first = [], ...others] = document.groups.length === 0 ? [] : units.map(unit => listGroupsAround(document, findAround(document, unit)));

  return first.findLast((group, depth) => others.every(around => around[depth] === group)) ?? null;
}

/**
 * @description
 * Tell which group something new goes into: the one that was gone into, or the nearest around it in which its own groups do not come to stand too deep.
 * So what is drawn, added or pasted stands where the work is, and next to nothing outside of every group.
 *
 * @param depth - How many groups stand in one another in what is new, none unless given
 * @returns The id of the group, or null for outside of every group
 */
export function readEntered(depth: number = 0): TNullable<string> {
  const { state } = useDocumentStore.getState().history.present;
  const around = listGroupsAround(state, findEntered(state, getSelectedUnits()));

  return around.findLast(group => (getGroupDepth(state, group) ?? 0) + depth <= MAX_GROUP_DEPTH) ?? null;
}
