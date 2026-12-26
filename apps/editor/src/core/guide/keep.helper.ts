import type { IDocument } from "@satd/model";
import type { IGuide } from "@satd/snap";

import type { TSavedGuide } from "../types/guide.type.ts";

import { isObject } from "@eoussama/core";
import { EAxis } from "@satd/snap";
import { createId } from "../utils/id.ts";
import { clampGuide } from "./guide.helper.ts";



/*
 * How a project has its guides.
 *
 * A guide is no TextDraw: the game is given none, and nothing that reads a document finds one in it. It is a part of the work all the same,
 * so that making, moving and removing one is a step like any other. There is one history, the document's, and each of its documents has guides:
 * going to a document takes its guides along, as it takes its text. A change of the guides alone is another document with the same TextDraws.
 *
 * - Whatever makes a document of the one before it knows nothing of guides. The store of the document hands them on (document.state.ts).
 * - A document that is read from a project is given those the project was saved with, and wherever it is opened they are there.
 */

/**
 * @description
 * No guides at all
 */
const NONE: ReadonlyArray<IGuide> = [];

/**
 * @description
 * The guides of each document, for as long as anything has it
 */
const kept = new WeakMap<IDocument, ReadonlyArray<IGuide>>();

/**
 * @description
 * Read the guides of a document, each where it is in canvas units
 *
 * @param document - The document
 * @returns Its guides, in the order they were made. The list is never changed in place.
 */
export function getGuides(document: IDocument): ReadonlyArray<IGuide> {
  return kept.get(document) ?? NONE;
}

/**
 * @description
 * Give a document guides, for one that was just read or made and is in no history yet
 *
 * @param document - The document
 * @param guides - Its guides
 */
export function setGuides(document: IDocument, guides: ReadonlyArray<IGuide>): void {
  kept.set(document, guides);
}

/**
 * @description
 * Hand the guides of a document on to the one that was made of it, unless that one has its own.
 * A document that has none is noted as having none as it is left, so that it is not handed those of a later one when it is gone back to.
 *
 * @param from - The document that is left
 * @param to - The one that was made of it, or another one of its history
 */
export function carryGuides(from: IDocument, to: IDocument): void {
  const guides = getGuides(from);

  for (const document of [from, to]) {
    if (!kept.has(document)) {
      kept.set(document, guides);
    }
  }
}

/**
 * @description
 * Make the document that has other guides and is the same in everything else
 *
 * @param document - The document
 * @param guides - The guides it is to have
 * @returns The other document, or the same one when those are its guides already
 */
export function withGuides(document: IDocument, guides: ReadonlyArray<IGuide>): IDocument {
  if (guides === getGuides(document)) {
    return document;
  }

  const changed = { ...document };

  kept.set(changed, guides);

  return changed;
}

/**
 * @description
 * Read guides from a value that is not trusted, such as what a project file says of them. Whatever is no guide is left out.
 * Two in one place are both read: one that is moved can lie on another, and a project that lost it as it was opened would say that it was changed.
 *
 * @param value - The value to read
 * @returns The guides, none when the value is no list
 */
export function readGuides(value: unknown): ReadonlyArray<IGuide> {
  const guides: Array<IGuide> = [];

  for (const entry of Array.isArray(value) ? value as ReadonlyArray<unknown> : []) {
    if (!isObject(entry) || (entry.axis !== EAxis.X && entry.axis !== EAxis.Y) || typeof entry.position !== "number" || !Number.isFinite(entry.position)) {
      continue;
    }

    guides.push({ id: createId(), axis: entry.axis, position: clampGuide(entry.position) });
  }

  return guides;
}

/**
 * @description
 * Write the guides of a document the way a project is saved with them
 *
 * @param document - The document
 * @returns Its guides, or undefined for a document with none, whose project then says nothing of any
 */
export function toSavedGuides(document: IDocument): ReadonlyArray<TSavedGuide> | undefined {
  const guides = getGuides(document);

  return guides.length === 0 ? undefined : guides.map(({ axis, position }) => ({ axis, position }));
}
