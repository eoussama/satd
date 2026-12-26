import type { ITextDraw, TTextDrawInit } from "@satd/model";

import type { IMenuItem, IMenuListing } from "../core/types/menu.type.ts";

import { createTextDraw } from "@satd/model";

import { useDocumentStore } from "../state/document.state.ts";



/**
 * @description
 * Put TextDraws in the document and select them all
 *
 * @param inits - What each differs from a TextDraw with the game's defaults, its id being its name
 */
export function fillDocument(...inits: ReadonlyArray<Partial<TTextDrawInit> & { readonly id: string }>): void {
  const textdraws = inits.map(init => createTextDraw({ name: init.id, ...init }));

  useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [...document.textdraws, ...textdraws] }), null, textdraws.map(textdraw => textdraw.id));
}

/**
 * @description
 * Read a TextDraw of the document
 *
 * @param id - Its id, the first one unless given
 * @returns The TextDraw
 */
export function readTextDraw(id?: string): ITextDraw {
  const { textdraws } = useDocumentStore.getState().history.present.state;
  const textdraw = id === undefined ? textdraws[0] : textdraws.find(other => other.id === id);

  if (textdraw === undefined) {
    throw new Error(`The document has no TextDraw ${id ?? ""}`);
  }

  return textdraw;
}

/**
 * @description
 * Count the steps that can be undone
 *
 * @returns How many there are
 */
export function countSteps(): number {
  return useDocumentStore.getState().history.past.length;
}

/**
 * @description
 * List the rows of a level of the command menu, without their headings
 *
 * @param listing - What the level lists
 * @returns The items, in order
 */
export function toRows(listing: IMenuListing): ReadonlyArray<IMenuItem> {
  return listing.sections.flatMap(section => section.rows);
}

/**
 * @description
 * Find a row of the command menu by its id
 *
 * @param items - The rows
 * @param id - The id
 * @returns The row
 */
export function findRow(items: ReadonlyArray<IMenuItem>, id: string): IMenuItem {
  const item = items.find(other => other.id === id);

  if (item === undefined) {
    throw new Error(`The menu has no row ${id} among ${items.map(other => other.id).join(", ")}`);
  }

  return item;
}
