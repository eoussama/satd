import type { IGroup, ITextDraw } from "@satd/model";
import type { IPoint } from "@satd/viewport";

import { roundToStep } from "@satd/snap";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { toLead } from "../piece/lead.helper.ts";
import { getJointBounds } from "../textdraw/joint.helper.ts";
import { readStep } from "../tool/subject.helper.ts";
import { worldToCanvasRect } from "../view/units.helper.ts";



/**
 * @description
 * Tell how far to move some TextDraws for the middle of what the game draws of them to be at a place.
 * The first of them lands on a round position while positions are rounded, and the others keep their distance from it.
 *
 * @param textdraws - The TextDraws, at least one
 * @param place - The place, in canvas units
 * @param groups - The groups of the document they are of
 * @returns How far to move them, in canvas units
 */
export function centerOn(textdraws: ReadonlyArray<ITextDraw>, place: IPoint, groups: ReadonlyArray<IGroup>): IPoint {
  const layout = readScreenLayout();
  const bounds = getJointBounds(textdraws, layout, groups);
  const [topmost] = textdraws;
  const first = topmost === undefined ? undefined : toLead(textdraws, topmost, groups);
  const step = readStep() ?? 0;

  if (bounds === null || first === undefined) {
    return { x: 0, y: 0 };
  }

  const { x, y, width, height } = worldToCanvasRect(bounds, layout.screen);

  return {
    x: roundToStep(first.position.x + place.x - x - width / 2, step) - first.position.x,
    y: roundToStep(first.position.y + place.y - y - height / 2, step) - first.position.y,
  };
}
