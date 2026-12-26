import type { IGuide, TAxis } from "@satd/snap";

import { getGuides, withGuides } from "../core/guide/keep.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";



/**
 * @description
 * Give the store's document guides, as one step, with none of them selected
 *
 * @param places - The axis each is on and where it is, in canvas units. Its id is the two together, such as "x320".
 */
export function layGuides(...places: ReadonlyArray<readonly [axis: TAxis, position: number]>): void {
  const guides = places.map(([axis, position]): IGuide => ({ id: `${axis}${position}`, axis, position }));

  useDocumentStore.getState().change("Fill", document => withGuides(document, guides));
}

/**
 * @description
 * Read where the guides of the store's document are
 *
 * @returns The axis and the place of each, such as "x 320", in the order they were made
 */
export function readPlaces(): ReadonlyArray<string> {
  return getGuides(useDocumentStore.getState().history.present.state).map(({ axis, position }) => `${axis} ${position}`);
}
