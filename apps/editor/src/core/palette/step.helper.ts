import type { IDocument } from "@satd/model";

import type { IPaletteChange } from "../types/palette.type.ts";

import { isSamePalette } from "@satd/model";



/*
 * What the steps of a project did to the palettes of the browser.
 *
 * A palette is of no document, and a change of one is a step of the project it was made in all the same: so one undo takes back the last thing that was done,
 * whatever that was. Beside the document a step made stands what it made of each palette. An undo of the step has the browser go back to what there was before it,
 * and a redo to what there was after, where nobody made anything else of the palette since (watch.helper.ts). It belongs to the step and not to the document:
 * what a palette was in the document before says nothing, since another tab can have changed it in between.
 *
 * A step that came from another tab has none of this beside it, which is why undoing it there stays there.
 */

/**
 * @description
 * What the step that made each document did to the palettes, for as long as a history has the document
 */
const steps = new WeakMap<IDocument, ReadonlyArray<IPaletteChange>>();

/**
 * @description
 * Read what the step that made a document did to the palettes of the browser
 *
 * @param document - The document
 * @returns What became of each palette, none for any other step
 */
export function readPaletteStep(document: IDocument): ReadonlyArray<IPaletteChange> {
  return steps.get(document) ?? [];
}

/**
 * @description
 * Make one of what became of palettes and what became of them after that: each began at what it began at first, and is nothing once it is back there
 *
 * @param changes - What became of each palette
 * @param later - What became of each after that
 * @returns What became of each in all
 */
export function joinChanges(changes: ReadonlyArray<IPaletteChange>, later: ReadonlyArray<IPaletteChange>): ReadonlyArray<IPaletteChange> {
  const toId = ({ after, before }: IPaletteChange): string | undefined => (after ?? before)?.id;
  const joined = later.map((change) => {
    const begun = changes.find(other => toId(other) === toId(change));

    return begun === undefined ? change : { before: begun.before, after: change.after, index: begun.before === null ? change.index : begun.index };
  });
  const others = changes.filter(other => later.every(change => toId(change) !== toId(other)));

  return [...others, ...joined].filter(({ after, before }) => !isSamePalette(before, after));
}

/**
 * @description
 * Note what the step that made a document did to the palettes of the browser. What it did to one before, as a step does that goes on, is one with that.
 *
 * @param document - The document
 * @param changes - What became of each palette
 */
export function notePaletteStep(document: IDocument, changes: ReadonlyArray<IPaletteChange>): void {
  steps.set(document, joinChanges(readPaletteStep(document), changes));
}

/**
 * @description
 * Hand what a step did to the palettes on to the document it makes in place of the one it made before, as a step does that goes on
 *
 * @param from - The document it made before
 * @param to - The one it makes now
 */
export function carryPaletteStep(from: IDocument, to: IDocument): void {
  const known = steps.get(from);

  if (known !== undefined && from !== to) {
    steps.set(to, known);
  }
}
