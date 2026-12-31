import type { IDocument, INamedPlace } from "@satd/model";



/*
 * What followed a color that somebody took out of a palette in another tab.
 *
 * A color that is deleted leaves everything that followed it free, in every project that is open. When that is undone where it was done, all of it is to follow again,
 * whatever was done in the other projects meanwhile. There is one history for each of them, and none of them is touched for that: what was lost stands
 * beside the document instead, and is handed on from one to the next, as its guides are.
 */

/**
 * @description
 * Nothing lost at all
 */
const NONE: ReadonlyArray<INamedPlace> = [];

/**
 * @description
 * What was lost in each document, for as long as anything has it
 */
const lost = new WeakMap<IDocument, ReadonlyArray<INamedPlace>>();

/**
 * @description
 * Read what followed a color in a document that is gone since
 *
 * @param document - The document
 * @returns What each color followed, and the number it had
 */
export function getLostColors(document: IDocument): ReadonlyArray<INamedPlace> {
  return lost.get(document) ?? NONE;
}

/**
 * @description
 * Check if anything was noted of a document yet, be it that nothing was lost in it. Nothing is of one that was just read.
 *
 * @param document - The document
 * @returns True if something was, false otherwise
 */
export function isLostNoted(document: IDocument): boolean {
  return lost.has(document);
}

/**
 * @description
 * Note what followed a color in a document that is gone since
 *
 * @param document - The document
 * @param places - What each color followed, and the number it had
 */
export function setLostColors(document: IDocument, places: ReadonlyArray<INamedPlace>): void {
  lost.set(document, places);
}

/**
 * @description
 * Hand what was lost in a document on to the one that was made of it, unless that one has its own. As with guides, a document that is left
 * is noted as it is, so that it is not handed what was lost in a later one when it is gone back to.
 *
 * @param from - The document that is left
 * @param to - The one that was made of it, or another one of its history
 */
export function carryLostColors(from: IDocument, to: IDocument): void {
  const places = getLostColors(from);

  for (const document of [from, to]) {
    if (!lost.has(document)) {
      lost.set(document, places);
    }
  }
}
