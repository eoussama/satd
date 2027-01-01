import type { IDocument } from "@satd/model";

import { getGuides } from "../guide/keep.helper.ts";



/**
 * @description
 * Check if two documents hold the same: the very same TextDraws, groups, palettes and settings, under the same name and with the same guides.
 * A step of the history can be another document with nothing in it that is other, as one that changes a palette the project does not use.
 *
 * @param first - A document
 * @param second - Another one
 * @returns True if they do, false otherwise
 */
export function isSameDocument(first: IDocument, second: IDocument): boolean {
  return first === second || (first.textdraws === second.textdraws
    && first.groups === second.groups
    && first.palettes === second.palettes
    && first.settings === second.settings
    && first.name === second.name
    && getGuides(first) === getGuides(second));
}
