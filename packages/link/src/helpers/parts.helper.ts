import type { ISheet, ISheetGroup, TSheetProperty } from "@satd/dsl";
import type { IPiece, ITextDraw, IVector2 } from "@satd/model";

import { ESheetProperty, SHEET_PROPERTY_SPECS } from "@satd/dsl";
import { EScope } from "@satd/model";
import { createPieceContent } from "@satd/prefab";



/**
 * @description
 * The line of something ready-made that says how its parts are called, in a text that leaves them out
 */
export const NAMES_PROPERTY = "piece-names";

/**
 * @description
 * What stands for the part in how the parts are called: card_* for card_fill and card_top_left
 */
export const PART_MARK = "*";

/**
 * @description
 * What the groups around something add to what is written in them, and the one that is asked for itself
 */
export interface IAround {

  /**
   * @description
   * How far their origins move what is written in them
   */
  readonly offset: IVector2;

  /**
   * @description
   * The properties they share with what stands in them
   */
  readonly shared: ReadonlySet<TSheetProperty>;
}

/**
 * @description
 * Tell what a part is called where what it is a part of is called otherwise
 *
 * @param piece - What it is a part of
 * @param part - The part
 * @returns The rest of it, such as top_left for panel_top_left
 */
export function toRest(piece: Pick<IPiece, "kind">, part: string): string {
  return part.startsWith(`${piece.kind}_`) ? part.slice(piece.kind.length + 1) : part;
}

/**
 * @description
 * Lay out what a group says it is
 *
 * @param piece - What the group says it is
 * @returns Its TextDraws in the order they are drawn, without those that were taken out of it, each with what its part is called. They are in no group.
 */
export function layParts(piece: IPiece): ReadonlyArray<readonly [part: string, textdraw: ITextDraw]> {
  return createPieceContent(piece, "", EScope.GLOBAL).textdraws.filter(({ part }) => !piece.without.includes(part ?? "")).map(textdraw => [toRest(piece, textdraw.part ?? ""), { ...textdraw, group: null }]);
}

/**
 * @description
 * Name a part after what it is a part of
 *
 * @param textdraw - The part
 * @param names - How the parts are called, with the mark in the place of each
 * @param part - What it is called among them
 * @returns The part under its name, which is its id as well
 */
export function toNamed(textdraw: ITextDraw, names: string, part: string): ITextDraw {
  const name = names.replace(PART_MARK, () => part);

  return { ...textdraw, id: name, name };
}

/**
 * @description
 * Tell what a group adds to what stands in it, with what the groups around it do
 *
 * @param outline - What stands where in the text
 * @param group - The group
 * @returns What they add. Whom a TextDraw is made for is not among what they share: what is ready-made has no say in that.
 */
export function readAround(outline: ISheet["outline"], group: ISheetGroup): IAround {
  const around: Array<ISheetGroup> = [];

  for (let next: ISheetGroup | undefined = group; next !== undefined; next = outline.groups[next.parent ?? -1]) {
    around.push(next);
  }

  const shared = around.flatMap(({ declarations }) => declarations.flatMap(({ property }) => property !== null && property !== ESheetProperty.SCOPE && SHEET_PROPERTY_SPECS[property].shared ? [property] : []));

  return { offset: around.reduce((sum, { origin }) => ({ x: sum.x + origin.x, y: sum.y + origin.y }), { x: 0, y: 0 }), shared: new Set(shared) };
}
