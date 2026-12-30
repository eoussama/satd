import type { IDocument, IGroup } from "@satd/model";

import { toDerivedId } from "@satd/dsl";
import { renameGroup } from "@satd/model";
import { GROUP_NAME_STEM } from "../consts/group.const.ts";
import { toRenamedId } from "../document/id.helper.ts";



/*
 * What a group is called. A name of a group is for people alone: the game never sees it, so it can be any text and need not be the only one of its kind.
 * The editor gives each group a name of its own all the same, for two of them to be told apart in the list of layers and in the comments of the code.
 * The id of a group follows its name as the id of a TextDraw does (core/document/id.helper.ts), among the ids of the groups.
 */

/**
 * @description
 * Say what a group is called wherever it is listed
 *
 * @param group - The group
 * @returns Its name, or what any group is called for one that nobody named, as one that was typed in the text without a name
 */
export function getGroupTitle(group: Pick<IGroup, "name">): string {
  return group.name.trim() === "" ? GROUP_NAME_STEM : group.name;
}

/**
 * @description
 * Find a name no group has: Group and the first number from 1 for a new one, and for a copy the name of what it copies with the next number that is free,
 * from 2 when that has none. So a copy of Group 1 is Group 2, and one of Card is Card 2.
 *
 * @param taken - The names the groups of the document have
 * @param like - The name of the group the new one is a copy of, when it is a copy
 * @returns The free name
 */
export function findFreeGroupName(taken: ReadonlySet<string>, like: string = `${GROUP_NAME_STEM} 0`): string {
  const [, stem = like, digits] = /^(.*?)(?: (\d{1,9}))?$/s.exec(like) ?? [];
  const isNamed = stem.trim() !== "";
  const base = isNamed ? stem : GROUP_NAME_STEM;
  let number = isNamed ? Number(digits ?? 1) + 1 : 1;

  while (taken.has(`${base} ${number}`)) {
    number++;
  }

  return `${base} ${number}`;
}

/**
 * @description
 * Find a name no group has for a copy of a group, as findFreeGroupName does. A copy of a prefab whose own name ends in a number is counted behind that:
 * the second one of Prefab 1 is Prefab 1 (2), where Prefab 2 is what another prefab is called.
 *
 * @param taken - The names the groups of the document have
 * @param group - The group that is copied
 * @returns The free name
 */
export function findFreeCopyName(taken: ReadonlySet<string>, group: Pick<IGroup, "copy" | "name">): string {
  const original = group.copy?.name ?? "";

  if (!/\d$/.test(original) || (group.name !== original && !group.name.startsWith(`${original} (`))) {
    return findFreeGroupName(taken, group.name);
  }

  let number = 2;

  while (taken.has(`${original} (${number})`)) {
    number++;
  }

  return `${original} (${number})`;
}

/**
 * @description
 * Name a group that is about to be made, and give it the id that name gives
 *
 * @param document - The document it is made in
 * @returns Its name and its id
 */
export function toNewGroup(document: IDocument): Pick<IGroup, "id" | "name"> {
  const name = findFreeGroupName(new Set(document.groups.map(group => group.name)));

  return { id: toDerivedId(name, new Set(document.groups.map(group => group.id))), name };
}

/**
 * @description
 * Give a group of a document another name, without the spaces around it. A name with nothing else in it is no name: the group keeps the one it has.
 * One that has the id its name gives has the one its new name gives from then on.
 *
 * @param document - The document the group is in
 * @param id - The id of the group
 * @param name - The new name
 * @returns The document with the group renamed and the id it has there, or the same document and the same id when the name does not change
 */
export function nameGroup(document: IDocument, id: string, name: string): readonly [document: IDocument, id: string] {
  const trimmed = name.trim();
  const current = document.groups.find(group => group.id === id);

  if (current === undefined || trimmed === "" || trimmed === current.name) {
    return [document, id];
  }

  const taken = new Set(document.groups.filter(group => group !== current).map(group => group.id));
  const next = { id: toRenamedId(id, current.name, trimmed, taken), name: trimmed };

  return [renameGroup(document, id, next), next.id];
}
