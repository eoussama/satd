import type { IGroup, ITextDraw } from "@satd/model";

import { readHolders } from "@satd/model";



/**
 * @description
 * Tell by which place several TextDraws that are moved together land on a round number: that of the one that leads them. One that is a part of something
 * ready-made leads by where the frame of that is. Its own place is worked out, as that of a round corner is, and is on no round number.
 *
 * @param textdraws - The TextDraws that are moved
 * @param lead - The one among them that leads
 * @param groups - The groups of the document they are of
 * @returns The one that leads, at the place that counts
 */
export function toLead(textdraws: ReadonlyArray<ITextDraw>, lead: ITextDraw, groups: ReadonlyArray<IGroup>): ITextDraw {
  if (lead.part === undefined || lead.group === null || !groups.some(({ piece }) => piece !== undefined)) {
    return lead;
  }

  const holders = readHolders(groups);
  const holder = holders.get(lead.group);
  const { piece } = groups.find(({ id }) => id === holder) ?? {};
  // One that was gone into and is moved by itself leads by its own place.
  const isWhole = textdraws.some(textdraw => textdraw !== lead && textdraw.part !== undefined && textdraw.group !== null && holders.get(textdraw.group) === holder);

  return piece === undefined || !isWhole ? lead : { ...lead, position: piece.place };
}
