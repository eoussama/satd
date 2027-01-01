import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, IPiece, ITextDraw } from "@satd/model";

import type { IFollowing, IPrefab } from "../types/index.ts";

import { EOwnField, readHolders } from "@satd/model";

import { isCopy, readParts } from "./copy.helper.ts";
import { isSameField } from "./field.helper.ts";
import { dropCopies } from "./hold.helper.ts";
import { settlePieces } from "./piece.helper.ts";
import { placePrefab } from "./update.helper.ts";



/*
 * A copy of a prefab that follows nothing anymore.
 *
 * It is a plain group with everything in it as it is. What is ready-made in the prefab was laid out by what that says of it until then, and says it by itself from then on:
 * as the prefab had it, with what the copy was given for the settings and as large as the copy was, and with what was changed on the copy told from there.
 * Nothing that is drawn changes with that, and something of which it would is a plain group.
 */

/**
 * @description
 * What tells of the prefabs of copies that are to follow nothing anymore
 */
export interface IUnfollowing {

  /**
   * @description
   * Finds the prefab of a copy, or null where nobody knows it
   */
  readonly toPrefab: (copy: ICopy) => TNullable<IPrefab>;

  /**
   * @description
   * What the document has to say to what comes into it
   */
  readonly following: IFollowing;
}

/**
 * @description
 * Something in a copy that is ready-made in the prefab
 */
interface IMadeIn {

  /**
   * @description
   * What the prefab says of it, where the copy has it
   */
  readonly piece: IPiece;

  /**
   * @description
   * Its TextDraws as the prefab has them there, each under the id and the name it has in the document
   */
  readonly parts: ReadonlyArray<ITextDraw>;
}

/**
 * @description
 * Find what is ready-made in the prefabs of some copies, as those have it
 *
 * @param document - The document, with the copies
 * @param groups - The ids of their groups
 * @param unfollowing - What tells of their prefabs
 * @returns Each thing, by the id of the group it is in the document
 */
function findMade(document: IDocument, groups: ReadonlySet<string>, unfollowing: IUnfollowing): ReadonlyMap<string, IMadeIn> {
  const parts = readParts(document);
  const made = new Map<string, IMadeIn>();

  for (const { copy, id } of document.groups.filter(isCopy)) {
    const prefab = groups.has(id) ? unfollowing.toPrefab(copy) : null;
    const own = parts.get(id);

    if (prefab === null || own === undefined || !prefab.document.groups.some(({ piece }) => piece !== undefined)) {
      continue;
    }

    const placed = placePrefab(prefab, copy, unfollowing.following);
    const holders = readHolders(placed.groups);
    const toGroup = (group: TNullable<string>): TNullable<string> => own.groups.get(group ?? "")?.id ?? null;

    for (const { id: part, piece } of placed.groups) {
      const group = own.groups.get(part);

      if (piece !== undefined && group !== undefined) {
        const { settings: _settings, ...said } = piece;
        const inside = placed.textdraws.filter(textdraw => textdraw.part !== undefined && holders.get(textdraw.group ?? "") === part);

        made.set(group.id, {
          piece: said,
          parts: inside.map(({ settings: _links, ...textdraw }) => {
            const known = own.textdraws.get(textdraw.id);

            // One that was taken out of the copy is there under an id nothing else goes by.
            return { ...textdraw, id: known?.id ?? `\0${group.id} ${textdraw.id}`, name: known?.name ?? textdraw.name, group: toGroup(textdraw.group) };
          }),
        });
      }
    }
  }

  return made;
}

/**
 * @description
 * Have things in a document that were in a copy be ready-made again
 *
 * @param document - The document, in which the copies are plain groups
 * @param made - What the things are, by the ids of their groups
 * @param following - What the document has to say to what comes into it
 * @returns The document with that, and the ids of the groups something would look other in
 */
function remake(document: IDocument, made: ReadonlyMap<string, IMadeIn>, following: IFollowing): readonly [document: IDocument, odd: ReadonlySet<string>] {
  const parts = new Map([...made.values()].flatMap(({ parts: inside }) => inside.map(textdraw => [textdraw.id, textdraw] as const)));
  const groups = document.groups.map((group) => {
    const piece = made.get(group.id)?.piece;

    return piece === undefined ? group : { ...group, piece };
  });
  const before = { ...document, groups, textdraws: [...document.textdraws.filter(({ id }) => !parts.has(id)), ...parts.values()] };
  const after = {
    ...document,
    groups,
    textdraws: document.textdraws.map((textdraw) => {
      const { own, part } = parts.get(textdraw.id) ?? {};

      return part === undefined ? textdraw : { ...textdraw, part, ...own === undefined ? null : { own } };
    }),
  };
  const settled = settlePieces(before, after, { toNames: () => following });
  const [now, ids, holders] = [new Map(settled.textdraws.map(textdraw => [textdraw.id, textdraw])), new Set(document.textdraws.map(({ id }) => id)), readHolders(groups)];
  const isOther = (textdraw: ITextDraw): boolean => {
    const other = now.get(textdraw.id);

    return other === undefined || Object.values(EOwnField).some(field => !isSameField(textdraw, other, field));
  };

  return [settled, new Set([...document.textdraws.filter(isOther), ...settled.textdraws.filter(({ id }) => !ids.has(id))].map(({ group }) => holders.get(group ?? "") ?? ""))];
}

/**
 * @description
 * Turn copies into plain groups that follow nothing. What is ready-made in the prefab of one is that again, and a copy of another prefab that was put into one stays a copy.
 *
 * @param document - The document
 * @param groups - The ids of the groups
 * @param unfollowing - What tells of their prefabs. Nobody knows them unless it is given, and nothing in them is ready-made then.
 * @returns The document, which is the very one it was when none of them is a copy
 */
export function makeUnique(document: IDocument, groups: ReadonlyArray<string>, unfollowing?: IUnfollowing): IDocument {
  const meant = new Set(groups);
  const loose = dropCopies(document, (_, id) => meant.has(id));

  if (loose === document || unfollowing === undefined) {
    return loose;
  }

  const made = findMade(document, meant, unfollowing);
  const [settled, odd] = made.size === 0 ? [loose, new Set<string>()] : remake(loose, made, unfollowing.following);
  const rest = new Map([...made].filter(([id]) => !odd.has(id)));

  if (odd.size === 0) {
    return settled;
  }

  // What would look other than it does is a plain group.
  const [kept, others] = rest.size === 0 ? [loose, new Set<string>()] : remake(loose, rest, unfollowing.following);

  return others.size === 0 ? kept : loose;
}
