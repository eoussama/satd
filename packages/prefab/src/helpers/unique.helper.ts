import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, IPiece, ITextDraw, TOwnField } from "@satd/model";

import type { IFollowing, IPrefab } from "../types/index.ts";

import { readHolders, settleGroups } from "@satd/model";
import { layPiece } from "@satd/piece";

import { isCopy, readParts } from "./copy.helper.ts";
import { takeField, withoutOwn } from "./field.helper.ts";
import { toFollowingWithin } from "./given.helper.ts";
import { dropCopies } from "./hold.helper.ts";
import { notePieces } from "./piece.helper.ts";
import { placePrefab } from "./update.helper.ts";



/*
 * A copy of a prefab that follows nothing anymore.
 *
 * It is a plain group with everything in it as it is. What is ready-made in the prefab was laid out by what that says of it until then, and says it by itself from then on:
 * as the prefab had it, with what the copy was given for the settings and as large as the copy was, and with what was changed on the copy told from there.
 * What is ready-made in a copy that is in the prefab is that as well: in there it is known by the prefab that one is of.
 * Nothing that is drawn changes with that. Where the copy stands is another place on the pixels of the screen than where the prefab does, so what is ready-made
 * in it is only laid out by its own place once it is changed again, which moves an edge by less than a pixel.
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
 * Have what is ready-made in the copies of others that are in a prefab say that it is, as if each of those was taken apart there
 *
 * @param prefab - The prefab
 * @param unfollowing - What tells of the others
 * @returns The prefab, which is the very one it was where it has no copies in it. One that is in itself, as two windows can bring about, is not gone into again.
 */
function revealMade(prefab: IPrefab, unfollowing: IUnfollowing): IPrefab {
  const { document, id } = prefab;
  const { following, toPrefab } = unfollowing;
  const copies = document.groups.filter(isCopy).map(group => group.id);

  return copies.length === 0
    ? prefab
    : { ...prefab, document: makeUnique(document, copies, { toPrefab: copy => copy.prefab === id ? null : toPrefab(copy), following: toFollowingWithin(following, document) }) };
}

/**
 * @description
 * Have a part of something ready-made that takes a setting of the prefab by itself, as one in a copy in there does, be what the thing is set to there.
 * What it has in its place is what the copy was given, which is told from that.
 *
 * @param textdraw - The part, as the prefab has it
 * @param laid - What the thing makes of it
 * @returns The part without the settings, which has as its own what was changed on it by hand alone
 */
function toLaidPart(textdraw: ITextDraw, laid: ITextDraw | undefined): ITextDraw {
  const fields = Object.keys(textdraw.settings ?? {}) as Array<TOwnField>;
  const { settings: _settings, ...part } = withoutOwn(textdraw, field => laid !== undefined && fields.includes(field));

  return laid === undefined ? part : fields.reduce((next, field) => takeField(next, laid, field), part);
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
  const revealed = new Map<IPrefab, IPrefab>();
  const reveal = (prefab: IPrefab): IPrefab => {
    const known = revealed.get(prefab) ?? revealMade(prefab, unfollowing);

    revealed.set(prefab, known);

    return known;
  };

  for (const { copy, id } of document.groups.filter(isCopy)) {
    const known = groups.has(id) ? unfollowing.toPrefab(copy) : null;
    const prefab = known === null ? null : reveal(known);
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
        const laid = new Map(inside.some(textdraw => textdraw.settings !== undefined) ? layPiece(piece).map(textdraw => [textdraw.id, textdraw]) : []);

        made.set(group.id, {
          piece: said,
          parts: inside.map((textdraw) => {
            const known = own.textdraws.get(textdraw.id);

            // One that was taken out of the copy is there under an id nothing else goes by.
            return { ...toLaidPart(textdraw, laid.get(textdraw.part ?? "")), id: known?.id ?? `\0${group.id} ${textdraw.id}`, name: known?.name ?? textdraw.name, group: toGroup(textdraw.group) };
          }),
        });
      }
    }
  }

  return made;
}

/**
 * @description
 * Have things in a document that were in a copy be ready-made again, right where they stand and as they are
 *
 * @param document - The document, in which the copies are plain groups
 * @param made - What the things are, by the ids of their groups
 * @returns The document with that
 */
function remake(document: IDocument, made: ReadonlyMap<string, IMadeIn>): IDocument {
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

  // One that has none of its parts left is a plain group, and a part that was put elsewhere is a part of nothing.
  return settleGroups(notePieces(before, after));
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

  return made.size === 0 ? loose : remake(loose, made);
}
