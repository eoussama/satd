import type { TNullable } from "@eoussama/core";
import type { ITextDraw, IVector2 } from "@satd/model";

import type { IDuplication } from "../types/duplication.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";



/**
 * @description
 * What some copies were made of
 */
interface IMade {

  /**
   * @description
   * Where the TextDraw each is a copy of was then, by the id of the copy
   */
  readonly places: ReadonlyMap<string, IVector2>;

  /**
   * @description
   * How far the copies were put from there by the editor itself, or null when it was somebody's choice
   */
  readonly put: TNullable<IVector2>;
}

/**
 * @description
 * How far apart two distances can be that are the same, in canvas units: the 32 bits the game holds a place in leave no more of one
 */
const NOISE = 0.001;

/**
 * @description
 * How many decimals a distance between two places is worth
 */
const DECIMALS = 4;

/**
 * @description
 * What the copies that are selected were made of, by the selection they became as they were made. The store keeps that very list for as long as
 * nothing else is selected, whatever is done to the copies, and brings it back with an undo, so that it tells copies that were just made
 * from the same ones picked again later.
 */
const made = new WeakMap<ReadonlyArray<string>, IMade>();

/**
 * @description
 * Check if two distances are the same
 *
 * @param first - A distance
 * @param second - Another distance
 * @returns True if they are, up to the noise of floats, false otherwise
 */
function isSameDistance(first: IVector2, second: IVector2): boolean {
  return Math.abs(first.x - second.x) < NOISE && Math.abs(first.y - second.y) < NOISE;
}

/**
 * @description
 * Take note of copies that were just made and are what is selected now, for the next ones to go on from where these end up
 *
 * @param textdraws - The TextDraws the document had before
 * @param duplication - The copies, and what they are copies of
 * @param put - How far the editor put them by itself, or null when they are where somebody dragged them, or asked for them again
 */
export function noteCopies(textdraws: ReadonlyArray<ITextDraw>, duplication: Pick<IDuplication, "copies" | "sources">, put: TNullable<IVector2>): void {
  const positions = new Map(textdraws.map(textdraw => [textdraw.id, textdraw.position]));
  const places = duplication.copies.flatMap((id, index) => {
    const place = positions.get(duplication.sources[index] ?? "");

    return place === undefined ? [] : [[id, place] as const];
  });

  made.set(useDocumentStore.getState().selection, { places: new Map(places), put });
}

/**
 * @description
 * Have copies that were just made still be those once one of them goes by another id, as it does with another name
 *
 * @param selection - What was selected before that
 * @param follow - Tells the id one goes by now from the one it had
 */
export function carryCopies(selection: ReadonlyArray<string>, follow: (id: string) => string): void {
  const known = made.get(selection);

  if (known !== undefined) {
    made.set(useDocumentStore.getState().selection, { ...known, places: new Map(Array.from(known.places, ([id, place]) => [follow(id), place])) });
  }
}

/**
 * @description
 * Find how far the next copies go when what is selected is still the copies that were just made, and they were moved since:
 * as far again from them as they are from what they are copies of. A row of cards is one that is duplicated, moved into place, and duplicated again.
 *
 * @returns The distance, in canvas units, or null when what is selected is anything else, or was left where the editor put it,
 * lies right on what it is a copy of, or was moved apart
 */
export function findRepeatOffset(): TNullable<IVector2> {
  const { history, selection } = useDocumentStore.getState();
  const { places, put } = made.get(selection) ?? { places: null, put: null };

  if (places === null) {
    return null;
  }

  const offsets = history.present.state.textdraws.flatMap(({ id, position }) => {
    const place = places.get(id);

    return place === undefined ? [] : [{ x: Number((position.x - place.x).toFixed(DECIMALS)), y: Number((position.y - place.y).toFixed(DECIMALS)) }];
  });
  const [offset] = offsets;
  const isMoved = offset !== undefined && offsets.every(other => isSameDistance(other, offset)) && !isSameDistance(offset, { x: 0, y: 0 });

  return isMoved && (put === null || !isSameDistance(offset, put)) ? offset : null;
}
