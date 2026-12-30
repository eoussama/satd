import type { ICopy, IDocument, IGroup, ITextDraw } from "@satd/model";

import type { IPrefab } from "../types/index.ts";

import { readHolders } from "@satd/model";

import { isCopy, listCopies } from "./copy.helper.ts";



/**
 * @description
 * Check if a prefab holds another one, as a copy that is in it or in a prefab that it holds
 *
 * @param prefabs - The prefabs there are, by their ids
 * @param holder - The id of the one that may hold the other
 * @param held - The id of the other
 * @returns True if it does, false otherwise, as when nobody knows what is in it
 */
export function holdsPrefab(prefabs: ReadonlyMap<string, IPrefab>, holder: string, held: string): boolean {
  const seen = new Set<string>();
  const rest = [holder];

  for (let id = rest.pop(); id !== undefined; id = rest.pop()) {
    const prefab = seen.has(id) ? undefined : prefabs.get(id);

    seen.add(id);

    for (const { copy } of prefab === undefined ? [] : listCopies(prefab.document)) {
      if (copy.prefab === held) {
        return true;
      }

      rest.push(copy.prefab);
    }
  }

  return false;
}

/**
 * @description
 * Check if a prefab can be put in another one: it is not that one, and does not hold it. A prefab in itself would have no end.
 *
 * @param prefabs - The prefabs there are, by their ids
 * @param holder - The id of the one it is to be put in
 * @param held - The id of the prefab
 * @returns True if it can, false otherwise
 */
export function canHold(prefabs: ReadonlyMap<string, IPrefab>, holder: string, held: string): boolean {
  return holder !== held && !holdsPrefab(prefabs, held, holder);
}

/**
 * @description
 * Have copies of a document follow nothing anymore: each is a plain group from then on, with everything in it as it is
 *
 * @param document - The document
 * @param isMeant - Tells of a copy, and of the id of its group, whether it is to follow nothing
 * @returns The document, which is the very one it was when it has none of them
 */
export function dropCopies(document: IDocument, isMeant: (copy: ICopy, id: string) => boolean): IDocument {
  const dropped = new Set(document.groups.filter(isCopy).filter(({ copy, id }) => isMeant(copy, id)).map(({ id }) => id));

  if (dropped.size === 0) {
    return document;
  }

  const holders = readHolders(document.groups);

  /**
   * @description
   * Have something be a part of nothing where the copy it is a part in is dropped. Another copy may be around that one, whose parts are others.
   *
   * @param member - The TextDraw or the group
   * @returns It, which is the very one it was where it stays a part
   */
  const loosen = <T extends IGroup | ITextDraw>(member: T): T => {
    if (member.part === undefined || !dropped.has(holders.get(member.group ?? "") ?? "")) {
      return member;
    }

    const { own: _own, part: _part, ...loose } = member as T & Pick<ITextDraw, "own">;

    return loose as T;
  };

  const groups = document.groups.map((group) => {
    const { copy: _copy, ...plain } = loosen(group);

    return dropped.has(group.id) ? plain : loosen(group);
  });

  return { ...document, groups, textdraws: document.textdraws.map(loosen) };
}
