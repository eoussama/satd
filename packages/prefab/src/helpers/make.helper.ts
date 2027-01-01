import type { ICopy, IDocument, IGroup, IGroupMember, ITextDraw, TMember, TSettingLinks } from "@satd/model";

import type { IPrefab, IPrefabInit } from "../types/index.ts";

import { createDocument, dropUnusedPalettes, EMemberKind, EOwnField, settleGroups, toMembers, withMembers } from "@satd/model";

import { toTextDrawPart } from "./copy.helper.ts";
import { readPartTakers } from "./given.helper.ts";
import { dropCopies } from "./hold.helper.ts";
import { dropSettings } from "./setting.helper.ts";
import { createMark } from "./version.helper.ts";



/**
 * @description
 * What of a document can be put into another one: TextDraws, the groups they are in, and the palettes their colors follow
 */
export type TPrefabContent = Pick<IDocument, "groups" | "palettes" | "textdraws">;

/**
 * @description
 * Find a group with what stands in it
 *
 * @param members - What stands in the document
 * @param id - The id of the group
 * @returns The group, or undefined when it is not there
 */
export function findGroupMember(members: ReadonlyArray<TMember>, id: string): IGroupMember | undefined {
  for (const member of members) {
    const found = member.kind === EMemberKind.TEXTDRAW ? undefined : member.group.id === id ? member : findGroupMember(member.members, id);

    if (found !== undefined) {
      return found;
    }
  }

  return undefined;
}

/**
 * @description
 * Tell how a copy that was just made of a prefab stands to it: right where the prefab is, as large, and with nothing of its own
 *
 * @param prefab - The prefab
 * @returns What the group of the copy says of it
 */
function createCopy(prefab: IPrefab): ICopy {
  return { prefab: prefab.id, name: prefab.document.name, version: prefab.version, place: prefab.origin, scale: { x: 1, y: 1 }, without: [], isArranged: false };
}

/**
 * @description
 * Have a group be the part of a prefab it is there. A copy of another prefab that is in the prefab is a plain group in the copies of that, and so is
 * what is ready-made: all that is in one of those follows the one it is of, and the prefab itself follows the other.
 *
 * @param group - The group, as the prefab has it
 * @returns The part
 */
function toGroupPart(group: IGroup): IGroup {
  const { copy: _copy, piece: _piece, ...rest } = group;

  return { ...rest, part: group.id };
}

/**
 * @description
 * Make a prefab of a group: what is in it, right where it stands, with everything under the name and the id it has.
 * A copy of another prefab that is in the group is one in the prefab too, and the prefab has the palettes its colors follow. It has no settings until it is given some:
 * those of a prefab it was made in are of that one. The document stays as it is.
 *
 * @param document - The document
 * @param group - The id of the group
 * @param init - The id of the prefab, what it is called, and the time, which is its first version
 * @returns The prefab, with nothing in it when the document has no such group
 */
export function createPrefab(document: Pick<IDocument, "groups" | "palettes" | "textdraws">, group: string, init: IPrefabInit): IPrefab {
  const content = dropSettings(dropUnusedPalettes(withMembers(createDocument({ name: init.name, palettes: document.palettes }), findGroupMember(toMembers(document), group)?.members ?? [])));

  return { id: init.id, document: content, ...createMark(content, init.now) };
}

/**
 * @description
 * Have the group a prefab was made of be the first copy of it. Nothing that is drawn changes.
 * It is no part of a copy around it anymore, and one that has nothing else of its own prefab is a plain group from then on, as the rules of groups have it.
 * Where the document is that of a prefab itself, each text and each color in there goes on taking the setting of that it took, as its own.
 *
 * @param document - The document, as it was when the prefab was made of the group
 * @param group - The id of the group
 * @param prefab - The prefab
 * @returns The document with the copy
 */
export function becomeCopy(document: IDocument, group: string, prefab: IPrefab): IDocument {
  // What the group was a copy of before, and what was one in it, follows the new prefab alone from now on.
  const inside = new Set([group, ...prefab.document.groups.map(({ id }) => id)]);
  const loose = dropCopies(document, (_, id) => inside.has(id));
  const textdraws = new Set(prefab.document.textdraws.map(({ id }) => id));
  const takers = readPartTakers(document);
  const toPart = (textdraw: ITextDraw): ITextDraw => {
    const settings = takers.get(textdraw.id);

    return settings === undefined ? toTextDrawPart(textdraw) : { ...toTextDrawPart(textdraw), own: Object.values(EOwnField).filter(field => settings[field] !== undefined), settings: settings as TSettingLinks };
  };
  const toCopy = ({ part: _part, piece: _piece, ...other }: IGroup): IGroup => ({ ...other, copy: createCopy(prefab) });

  return settleGroups({
    ...loose,
    textdraws: loose.textdraws.map(textdraw => textdraws.has(textdraw.id) ? toPart(textdraw) : textdraw),
    groups: loose.groups.map(other => other.id === group ? toCopy(other) : inside.has(other.id) ? toGroupPart(other) : other),
  });
}

/**
 * @description
 * Make a new copy of a prefab, to be put into a document: a group that is called what the prefab is, with everything of it in there,
 * right where the prefab has it. Whoever puts it in gives everything a name and an id that are free there.
 *
 * @param prefab - The prefab
 * @returns The TextDraws, the groups, the one that is the copy the first, and the palettes
 */
export function createCopyContent(prefab: IPrefab): TPrefabContent {
  const { groups, name, palettes, textdraws } = prefab.document;
  const taken = new Set(groups.map(({ id }) => id));
  let id = prefab.id;

  while (taken.has(id)) {
    id = `${id}_`;
  }

  const settle = <T extends IGroup | ITextDraw>(member: T): T => member.group === null ? { ...member, group: id } : member;

  return {
    textdraws: textdraws.map(textdraw => settle(toTextDrawPart(textdraw))),
    groups: textdraws.length === 0 ? [] : [{ id, name, group: null, copy: createCopy(prefab) }, ...groups.map(group => settle(toGroupPart(group)))],
    palettes,
  };
}
