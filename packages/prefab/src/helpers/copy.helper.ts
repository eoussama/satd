import type { IDocument, IGroup, ITextDraw } from "@satd/model";

import { isHolder, readHolders } from "@satd/model";



/**
 * @description
 * A group that is a copy of a prefab
 */
export type TCopyGroup = IGroup & Required<Pick<IGroup, "copy">>;

/**
 * @description
 * What of a copy is a part of its prefab, or of something ready-made a part of that
 */
export interface ICopyParts {

  /**
   * @description
   * Its TextDraws, each by the part it is, in the order of the document
   */
  readonly textdraws: ReadonlyMap<string, ITextDraw>;

  /**
   * @description
   * Its groups, each by the part it is
   */
  readonly groups: ReadonlyMap<string, IGroup>;
}

/**
 * @description
 * What was found last, by the document it was found in: whoever asks for one copy after another asks for the same document each time.
 * No more than the last one is kept, since a history has hundreds. A document is never changed in place.
 */
let found = new WeakMap<object, ReadonlyMap<string, ICopyParts>>();

/**
 * @description
 * Check if a group is a copy of a prefab
 *
 * @param group - The group
 * @returns True if it says which it is of, false otherwise
 */
export function isCopy(group: IGroup): group is TCopyGroup {
  return group.copy !== undefined;
}

/**
 * @description
 * List the copies of a document
 *
 * @param document - The document
 * @param prefab - The id of the prefab they are of, which is any unless given
 * @returns Their groups, in the order of the document
 */
export function listCopies(document: Pick<IDocument, "groups">, prefab?: string): Array<TCopyGroup> {
  return document.groups.filter(isCopy).filter(({ copy }) => prefab === undefined || copy.prefab === prefab);
}

/**
 * @description
 * Find what of each copy of a document is a part of its prefab, and what of everything ready-made is a part of that.
 * What stands in one that is in another one is of the inner one alone, and that is no part of the outer one, whatever it says.
 *
 * @param document - The document
 * @returns The parts of each, by the id of its group
 */
export function readParts(document: Pick<IDocument, "groups" | "textdraws">): ReadonlyMap<string, ICopyParts> {
  const known = found.get(document);

  if (known !== undefined) {
    return known;
  }

  const holders = readHolders(document.groups);
  const parts = new Map(document.groups.filter(isHolder).map(({ id }) => [id, { textdraws: new Map<string, ITextDraw>(), groups: new Map<string, IGroup>() }]));

  for (const textdraw of parts.size === 0 ? [] : document.textdraws) {
    if (textdraw.part !== undefined && textdraw.group !== null) {
      parts.get(holders.get(textdraw.group) ?? "")?.textdraws.set(textdraw.part, textdraw);
    }
  }

  for (const group of parts.size === 0 ? [] : document.groups) {
    if (group.part !== undefined && group.group !== null && !isHolder(group)) {
      parts.get(holders.get(group.group) ?? "")?.groups.set(group.part, group);
    }
  }

  found = new WeakMap([[document, parts]]);

  return parts;
}

/**
 * @description
 * Have a TextDraw be the part of a prefab it is there, with nothing of its own. Which settings of the prefab it takes is known there.
 *
 * @param textdraw - The TextDraw, as the prefab has it
 * @returns The part
 */
export function toTextDrawPart(textdraw: ITextDraw): ITextDraw {
  const { own: _own, settings: _settings, ...rest } = textdraw;

  return { ...rest, part: textdraw.id };
}
