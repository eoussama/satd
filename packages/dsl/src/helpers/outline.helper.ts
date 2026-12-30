import type { TNullable } from "@eoussama/core";

import type { TSheetProperty } from "../enums/index.ts";
import type { ISheetDeclaration, ISheetOutline, ISheetValue } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";

import { SHEET_PROPERTY_SPECS } from "../consts/index.ts";
import { ESheetProperty } from "../enums/index.ts";



/**
 * @description
 * List the blocks a rule takes its values from, the nearest first: the rule itself, the group right around it,
 * the group around that, and so on outward
 *
 * @param outline - The outline of the sheet
 * @param index - The place of the TextDraw in the document
 * @returns The declarations of each of those blocks
 */
function listBlocks(outline: ISheetOutline, index: number): Array<ReadonlyArray<ISheetDeclaration>> {
  const rule = outline.rules[index];
  const blocks = isNil(rule) ? [] : [rule.declarations];
  let group = isNil(rule?.group) ? undefined : outline.groups[rule.group];

  while (isDefined(group)) {
    blocks.push(group.declarations);
    group = isNil(group.parent) ? undefined : outline.groups[group.parent];
  }

  return blocks;
}

/**
 * @description
 * Find the value that decides one number of a property of a TextDraw: where it is written, and what it set.
 * It is the last one that could be read in the rule of the TextDraw, or else in the nearest group around it
 * that has one. It is what a field of an editor points at, and what tells which line of which group
 * a value comes from. An id is that of the block it is written in, so no rule has the one of a group, nor has it what the group says of itself as a copy. Asked for the origin, which is no property of a TextDraw, it finds the one the nearest
 * group around the rule writes.
 * See "It dresses them" in docs/dsl.md.
 *
 * @param outline - The outline of the sheet
 * @param index - The place of the TextDraw in the document
 * @param property - The property
 * @param component - Which of the numbers of the property, from 0, which is the first if not given
 * @param isInherited - Whether to leave the rule's own declarations out, and tell what the groups around it give
 * @returns The value, or null when nobody wrote one, so that the TextDraw has the default
 */
export function findSheetValue(outline: ISheetOutline, index: number, property: TSheetProperty, component: number = 0, isInherited: boolean = false): TNullable<ISheetValue> {
  const blocks = listBlocks(outline, index).slice(isInherited ? 1 : 0, property === ESheetProperty.ORIGIN || SHEET_PROPERTY_SPECS[property].shared ? undefined : 1);
  const values = blocks.flatMap(block => block.toReversed().filter(declaration => declaration.property === property).map(declaration => declaration.values[component]));

  return values.find(value => isDefined(value?.value)) ?? null;
}
