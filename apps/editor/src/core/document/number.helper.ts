import type { IDocument, IGroup, ITextDraw } from "@satd/model";



/**
 * @description
 * Check if every number of a TextDraw that is worked out is one a file can hold. The others are whole numbers that are picked or typed.
 *
 * @param textdraw - The TextDraw
 * @returns True if they are, false otherwise
 */
function isTextDrawHeld(textdraw: ITextDraw): boolean {
  const { letterSize, position, preview: { rotation, zoom }, textSize } = textdraw;

  return [position.x, position.y, letterSize.x, letterSize.y, textSize.x, textSize.y, rotation.x, rotation.y, rotation.z, zoom].every(Number.isFinite);
}

/**
 * @description
 * Check if every number a group says of itself, as a copy or as something ready-made, is one a file can hold
 *
 * @param group - The group
 * @returns True if they are, as for a plain one, false otherwise
 */
function isGroupHeld(group: IGroup): boolean {
  const { copy, piece } = group;

  return [copy?.place, copy?.scale, piece?.place, piece?.size].every(pair => pair === undefined || (Number.isFinite(pair.x) && Number.isFinite(pair.y)));
}

/**
 * @description
 * Leave a document as it was where a change of it comes to a number that is none, or to more than the game can hold, as aligning what a file has
 * at the very end of what a number reaches does. No file holds such a number, and nobody could open the project again once it was kept.
 *
 * @param before - The document before the change
 * @param after - The document after it
 * @returns The document after, or the very one before where that is not one that could be opened again
 */
export function keepNumbers(before: IDocument, after: IDocument): IDocument {
  const isHeld = after.textdraws.every((textdraw, index) => textdraw === before.textdraws[index] || isTextDrawHeld(textdraw))
    && after.groups.every((group, index) => group === before.groups[index] || isGroupHeld(group));

  return isHeld ? after : before;
}
