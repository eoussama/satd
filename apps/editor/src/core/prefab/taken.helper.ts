import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";
import type { IPrefabMark } from "@satd/prefab";

import { countTaken, countVersion } from "@satd/prefab";



/*
 * Which version a prefab that is open is in.
 *
 * What is changed on it is another version, counted on from the one the browser keeps. One that came from elsewhere and took its place is no such change:
 * it has a version and a corner of its own, which its copies elsewhere go by. Neither is the one before, once that is undone. So what is kept beside each of the two
 * is noted, and goes by which document it is: a document is never changed in place, and undoing a step brings the very one back.
 */

/**
 * @description
 * What was kept beside each document that took the place of another, and beside the one it took the place of
 */
const marks = new WeakMap<IDocument, IPrefabMark>();

/**
 * @description
 * Note what is kept beside a document of a prefab, for as long as anything has it
 *
 * @param document - The document
 * @param mark - What is kept beside it
 */
export function noteMark(document: IDocument, mark: IPrefabMark): void {
  marks.set(document, mark);
}

/**
 * @description
 * Tell what is to be kept beside a prefab that is open as it is now
 *
 * @param mark - What is kept beside it, or null for a project that is none
 * @param before - What was in it as the browser last kept it
 * @param after - What is in it now
 * @returns What is kept beside it from now on, or null for a project that is none
 */
export function countOn(mark: TNullable<IPrefabMark>, before: IDocument, after: IDocument): TNullable<IPrefabMark> {
  const noted = marks.get(after);

  if (mark === null) {
    return null;
  }

  return noted === undefined ? countVersion(mark, before, after, Date.now()) : countTaken({ ...mark, document: before }, { ...noted, document: after }, Date.now());
}
