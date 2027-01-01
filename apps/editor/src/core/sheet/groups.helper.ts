import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, IGroup, IPiece, ITextDraw } from "@satd/model";

import type { ISheetCluster, ISheetPlace, ISheetReading } from "../types/sheet.type.ts";
import type { ISheetLink } from "./palettes.helper.ts";

import { isSameSheetCopy, toDerivedId } from "@satd/dsl";
import { listGroupsAround, listGroupTextDraws } from "@satd/model";
import { createLink, matchPalettes } from "./palettes.helper.ts";



/*
 * The groups of the text and the groups of the document, which are the same ones: a group of the text in which a rule stands,
 * at any depth, is one of the document (docs/dsl.md, "Groups"). One in which none does is only in the text.
 */

/**
 * @description
 * Work out the id of each group from its name and from the id it writes, as the package does for a whole text
 *
 * @param clusters - The groups, in the order of the text
 * @param rules - The rules, for which groups have any
 * @returns The id of each group, null for one no rule stands in, or null for all when one is written twice, which is for the package to say
 */
export function deriveGroupIds(clusters: ReadonlyArray<ISheetCluster>, rules: ReadonlyArray<ISheetPlace>): TNullable<ReadonlyArray<TNullable<string>>> {
  const held = new Set<number>();
  const taken = new Set<string>();
  const cursors = new Map<string, number>();

  for (const { group } of rules) {
    for (let current = group; current !== null && !held.has(current); current = clusters[current]?.parent ?? null) {
      held.add(current);
    }
  }

  const ids: Array<TNullable<string>> = [];

  for (const [index, { claim, name }] of clusters.entries()) {
    if (!held.has(index)) {
      ids.push(null);
      continue;
    }

    if (claim !== null && taken.has(claim)) {
      return null;
    }

    const id = claim ?? toDerivedId(name ?? "", taken, cursors);

    taken.add(id);
    ids.push(id);
  }

  return ids;
}

/**
 * @description
 * Have what a text says is ready-made be all it was where a line of it cannot be read, and the very thing it was where nothing of it is another
 *
 * @param said - What the text says
 * @param isUnread - Whether something of that cannot be read
 * @param before - What it was before, or nothing
 * @returns What it is
 */
function holdPiece(said: IPiece | undefined, isUnread: boolean, before: IPiece | undefined): IPiece | undefined {
  return before !== undefined && (isUnread || (said !== undefined && isSameSheetCopy({ piece: said }, { piece: before }))) ? before : said;
}

/**
 * @description
 * Have what a text says of a copy of a prefab keep what it was given before where the line of that cannot be read
 *
 * @param said - What the text says
 * @param isUnread - Whether something of the line cannot be read
 * @param before - What it was before, or nothing
 * @returns What it is
 */
function holdCopy(said: ICopy, isUnread: boolean, before: ICopy | undefined): ICopy {
  if (!isUnread || before === undefined) {
    return said;
  }

  const { named: _named, values: _values, ...rest } = said;

  return { ...rest, ...before.values === undefined ? null : { values: before.values }, ...before.named === undefined ? null : { named: before.named } };
}

/**
 * @description
 * Take the groups of the text that are groups of the document
 *
 * @param reading - What the text says
 * @param before - The groups there were, for one of which a line cannot be read. There were none unless given.
 * @param link - What brings the colors that follow one of a palette to the ids of the document. They have those of the text unless given.
 * @returns The groups, in the order of the text
 */
export function toGroups(reading: Pick<ISheetReading, "groups">, before: ReadonlyArray<IGroup> = [], link: TNullable<Pick<ISheetLink, "toDocument">> = null): Array<IGroup> {
  const known = new Map(before.map(group => [group.id, group]));

  return reading.groups.flatMap(({ copy, id, isUnread = false, name, parent, part, piece }) => {
    if (id === null) {
      return [];
    }

    const held = holdPiece(piece === undefined || link === null ? piece : link.toDocument(piece), isUnread, known.get(id)?.piece);

    return [{
      id,
      name: name ?? "",
      group: reading.groups[parent ?? -1]?.id ?? null,
      ...copy === undefined ? null : { copy: holdCopy(link === null ? copy : link.toDocument(copy), isUnread, known.get(id)?.copy) },
      ...held === undefined ? null : { piece: held },
      ...part === undefined ? null : { part },
    }];
  });
}

/**
 * @description
 * Check if two lists of groups are the same groups, in the same order and in the same ones, and say the same of the prefabs they are copies of
 *
 * @param first - A list of groups
 * @param second - Another one
 * @returns True if nothing tells one from the other, false otherwise
 */
export function isSameGroups(first: ReadonlyArray<IGroup>, second: ReadonlyArray<IGroup>): boolean {
  return isSameNesting(first, second) && first.every((group, index) => isSameSheetCopy(group, second[index] ?? group));
}

/**
 * @description
 * Check if two lists of groups are the same groups, in the same order and in the same ones
 *
 * @param first - A list of groups
 * @param second - Another one
 * @returns True if they are, false otherwise
 */
export function isSameNesting(first: ReadonlyArray<IGroup>, second: ReadonlyArray<IGroup>): boolean {
  return first === second || (first.length === second.length && first.every(({ group, id, name }, index) => {
    const other = second[index];

    return other !== undefined && id === other.id && name === other.name && group === other.group;
  }));
}

/**
 * @description
 * Find the group each group of a document was before the document changed: the one with the same id, or the one that held the very same TextDraws
 * where it was given another name and the id that name gives
 *
 * @param before - The document before
 * @param after - The document after
 * @param pairs - For each TextDraw after, its place before, or -1 for one that is new
 * @returns The id each group had before, by the id it has after. A group that is new is not in it.
 */
export function pairGroups(before: Pick<IDocument, "groups" | "textdraws">, after: Pick<IDocument, "groups" | "textdraws">, pairs: ReadonlyArray<number>): ReadonlyMap<string, string> {
  const ids = new Set(before.groups.map(({ id }) => id));
  const paired = new Map(after.groups.flatMap(({ id }) => ids.has(id) ? [[id, id] as const] : []));
  const places = new Map(after.textdraws.map(({ id }, index) => [id, pairs[index] ?? -1]));

  for (const { id } of after.groups.filter(group => !ids.has(group.id))) {
    const held = listGroupTextDraws(after, [id]).map(textdraw => before.textdraws[places.get(textdraw) ?? -1]);
    const [first] = held;

    const known = first === undefined
      ? undefined
      : listGroupsAround(before, first.group).find((group) => {
          if (paired.has(group) || [...paired.values()].includes(group)) {
            return false;
          }

          const old = listGroupTextDraws(before, [group]);

          return old.length === held.length && old.every((textdraw, index) => textdraw === held[index]?.id);
        });

    if (known !== undefined) {
      paired.set(id, known);
    }
  }

  return paired;
}

/**
 * @description
 * Put what the text says of the groups into a document that says nothing of them, as one that was kept before there were groups does while the text
 * it was kept with is written in groups. The TextDraws have to be those of the text, in its order.
 *
 * @param document - The document
 * @param reading - What the text says
 * @returns The document with the groups of the text, or null when it has groups, the text has none, or the two do not go together
 */
export function adoptGroups(document: IDocument, reading: ISheetReading): TNullable<IDocument> {
  const groups = toGroups(reading, [], createLink(reading.palettes, matchPalettes(reading.palettes, document.palettes)));
  const isFor = reading.textdraws.length === document.textdraws.length && reading.textdraws.every(({ id }, index) => id === document.textdraws[index]?.id);

  if (document.groups.length > 0 || groups.length === 0 || !isFor) {
    return null;
  }

  return { ...document, groups, textdraws: document.textdraws.map((textdraw, index): ITextDraw => ({ ...textdraw, group: reading.textdraws[index]?.group ?? null })) };
}
