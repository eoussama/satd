import type { IDocument, ITextDraw, IVector2 } from "@satd/model";

import type { IDuplication } from "../types/duplication.type.ts";

import { toDerivedId } from "@satd/dsl";
import { DUPLICATE_OFFSET } from "../consts/document.const.ts";
import { carryGuides } from "../guide/keep.helper.ts";
import { findFreeName } from "../textdraw/name.helper.ts";
import { moveTextDraw } from "../textdraw/textdraw.helper.ts";
import { listIds } from "./id.helper.ts";



/**
 * @description
 * Give a document another name. Spaces around the name are dropped, and a name with nothing else in it is no name:
 * the document keeps the one it has.
 *
 * @param document - The document to rename
 * @param name - The new name
 * @returns The renamed document, or the same document when its name does not change
 */
export function renameDocument(document: IDocument, name: string): IDocument {
  const trimmed = name.trim();

  if (trimmed === "" || trimmed === document.name) {
    return document;
  }

  const renamed = { ...document, name: trimmed };

  carryGuides(document, renamed);

  return renamed;
}

/**
 * @description
 * Add a TextDraw to a document, after the ones it has, so that it is the last a script creates
 * and the game draws it over the others of its scope
 *
 * @param document - The document to add to
 * @param textdraw - The TextDraw to add, with an id and a name no TextDraw of the document has
 * @returns The document with the TextDraw at its end
 */
export function addTextDraw(document: IDocument, textdraw: ITextDraw): IDocument {
  return { ...document, textdraws: [...document.textdraws, textdraw] };
}

/**
 * @description
 * Add TextDraws from elsewhere to a document, over the others of their scope and in the order they have.
 * A name is kept unless the document has it already, as it does when what was copied is put back beside it,
 * and each has the id its name gives.
 *
 * @param document - The document
 * @param textdraws - The TextDraws, where they go
 * @returns The document with them, and the id each was given, in the order they were given in
 */
export function insertTextDraws(document: IDocument, textdraws: ReadonlyArray<ITextDraw>): readonly [document: IDocument, ids: ReadonlyArray<string>] {
  const names = new Set(document.textdraws.map(textdraw => textdraw.name));
  const ids = listIds(document);
  const skips = new Map<string, number>();
  const added = textdraws.map((textdraw) => {
    const name = names.has(textdraw.name) ? findFreeName(names, textdraw.name, skips) : textdraw.name;
    const id = toDerivedId(name, ids);

    names.add(name);
    ids.add(id);

    return { ...textdraw, id, name };
  });

  return [{ ...document, textdraws: [...document.textdraws, ...added] }, added.map(textdraw => textdraw.id)];
}

/**
 * @description
 * Remove TextDraws from a document, keeping the others in their order
 *
 * @param document - The document to remove from
 * @param ids - The ids of the TextDraws to remove
 * @returns The document without them, or the same document when it has none of them
 */
export function removeTextDraws(document: IDocument, ids: ReadonlyArray<string>): IDocument {
  const removed = new Set(ids);
  const textdraws = document.textdraws.filter(textdraw => !removed.has(textdraw.id));

  return textdraws.length === document.textdraws.length ? document : { ...document, textdraws };
}

/**
 * @description
 * Duplicate TextDraws of a document. The copies come together, in the order of what they are copies of, right after the last of those:
 * the copy of a card with a box, a picture and a price is a card of its own, in the layers and in the exported code,
 * and is drawn over the card it is a copy of. Each is a little down and to the right so that it does not hide what it is a copy of,
 * under a name of its own and with the id that name gives.
 *
 * @param document - The document to duplicate in
 * @param ids - The ids of the TextDraws to duplicate
 * @param offset - How far each copy is from what it is a copy of, in canvas units
 * @returns The document with the copies, their ids and those of what they are copies of, or the same document and no id when it has none of the TextDraws
 */
export function duplicateTextDraws(document: IDocument, ids: ReadonlyArray<string>, offset: IVector2 = DUPLICATE_OFFSET): IDuplication {
  const duplicated = new Set(ids);
  const names = new Set(document.textdraws.map(textdraw => textdraw.name));
  const taken = listIds(document);
  const skips = new Map<string, number>();
  const originals = document.textdraws.filter(textdraw => duplicated.has(textdraw.id));
  const end = document.textdraws.findLastIndex(textdraw => duplicated.has(textdraw.id)) + 1;

  const copies = originals.map((textdraw) => {
    const name = findFreeName(names, textdraw.name, skips);
    const copy = { ...moveTextDraw(textdraw, offset), id: toDerivedId(name, taken), name };

    names.add(name);
    taken.add(copy.id);

    return copy;
  });

  return {
    document: copies.length === 0 ? document : { ...document, textdraws: document.textdraws.toSpliced(end, 0, ...copies) },
    copies: copies.map(copy => copy.id),
    sources: originals.map(textdraw => textdraw.id),
  };
}
