import type { TNullable } from "@eoussama/core";
import type { IDocument, IMemberKey, TMember } from "@satd/model";

import { EMemberKind, toMembers } from "@satd/model";
import { toGroupUnit, toTextDrawUnit } from "./unit.helper.ts";



/**
 * @description
 * Name what stands somewhere in a document
 *
 * @param member - The group or the TextDraw
 * @returns The thing
 */
function toUnit(member: TMember): IMemberKey {
  return member.kind === EMemberKind.GROUP ? toGroupUnit(member.group.id) : toTextDrawUnit(member.textdraw.id);
}

/**
 * @description
 * List what is right in some groups, each group in it as one
 *
 * @param document - The document
 * @param ids - The ids of the groups, or null for what is outside of every group
 * @returns The groups and the TextDraws, in the order they are drawn
 */
export function listInside(document: IDocument, ids: TNullable<ReadonlyArray<string>>): Array<IMemberKey> {
  const members = toMembers(document);
  const groups = new Set(ids);
  const find = (inside: ReadonlyArray<TMember>): Array<IMemberKey> => inside.flatMap(member => member.kind === EMemberKind.TEXTDRAW ? [] : [...groups.has(member.group.id) ? member.members.map(toUnit) : [], ...find(member.members)]);

  return ids === null ? members.map(toUnit) : find(members);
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
