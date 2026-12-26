import type { TNullable } from "@eoussama/core";
import type { IGuide } from "@satd/snap";
import type { IPoint } from "@satd/viewport";

import { EAxis } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { GUIDE_ROOM } from "../consts/guide.const.ts";
import { getGuides } from "../guide/keep.helper.ts";
import { getShownPlace } from "../guide/place.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { toStageRect } from "../stage/handle.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { isUnderRuler } from "../view/camera.helper.ts";
import { readViewMode } from "../view/mode.helper.ts";
import { findStack } from "./stack.helper.ts";



/**
 * @description
 * A guide with where its line is on the stage, on its own axis, in CSS pixels
 */
type TLine = readonly [guide: IGuide, line: number];

/**
 * @description
 * Check if whoever presses near a guide means the TextDraw that lies there, and not the guide that runs over it.
 *
 * - What is selected is what is being worked with, and is taken hold of wherever it is pressed: its middle is where a guide often is.
 * - Any other is left as much of itself beside the guide as it takes to press it there. Where it is too small for that at this zoom,
 *   or other guides run too near, every press on it is for it. The guide is still there to be taken beside it.
 *
 * @param line - Where the guide is on the stage, on its own axis, in CSS pixels
 * @param guide - The guide
 * @param others - The other guides on its axis
 * @param place - Where the pointer is, in CSS pixels from the corner of the stage
 * @param reach - How far from its line a guide is taken, in CSS pixels
 * @returns True if the TextDraw is meant, false when it is the guide, or when there is no TextDraw
 */
function isTextDrawMeant(line: number, guide: IGuide, others: ReadonlyArray<TLine>, place: IPoint, reach: number): boolean {
  const { history, selection } = useDocumentStore.getState();
  const stack = findStack(place);
  const top = history.present.state.textdraws.find(textdraw => textdraw.id === stack[0]);

  if (top === undefined) {
    return false;
  }

  if (stack.some(id => selection.includes(id))) {
    return true;
  }

  const rect = toStageRect(getTextDrawBounds(top, readScreenLayout()), readViewMode(), useViewStore.getState().camera);
  const [start, size] = guide.axis === EAxis.X ? [rect.x, rect.width] : [rect.y, rect.height];
  const before = Math.max(start, ...others.filter(([, other]) => other <= line).map(([, other]) => other + reach));
  const after = Math.min(start + size, ...others.filter(([, other]) => other > line).map(([, other]) => other - reach));

  return Math.max(line - before, after - line) < reach * GUIDE_ROOM;
}

/**
 * @description
 * Find the guide a press at a place of the stage takes: the one it is nearest to, of those whose line it is on or beside.
 * What lies under a guide is still there to be pressed by whoever means it. Hidden guides are not there, and none is under a ruler.
 *
 * @param place - The place, in CSS pixels from the corner of the stage
 * @param reach - How far from its line a guide is taken, in CSS pixels
 * @returns The guide, or null when a press there is for something else
 */
export function findGuideAt(place: IPoint, reach: number): TNullable<IGuide> {
  const { camera, options, screen } = useViewStore.getState();
  const guides = getGuides(useDocumentStore.getState().history.present.state);

  if (!options.guides || guides.length === 0 || isUnderRuler(place, options)) {
    return null;
  }

  const { selected } = useGuideStore.getState();
  const mode = readViewMode();
  const lines = guides.map((guide): TLine => [guide, (getShownPlace(guide, screen, mode) - camera[guide.axis]) * camera.zoom]);
  const getDistance = ([guide, line]: TLine): number => Math.abs(place[guide.axis] - line);
  // Of two in one place it is the one that is selected, and otherwise the one made last, which is drawn over the other.
  const [nearest] = lines
    .filter(line => getDistance(line) <= reach)
    .toReversed()
    .toSorted((first, second) => getDistance(first) - getDistance(second) || Number(second[0].id === selected) - Number(first[0].id === selected));

  if (nearest === undefined) {
    return null;
  }

  const [guide, line] = nearest;

  return isTextDrawMeant(line, guide, lines.filter(([other]) => other.axis === guide.axis && other !== guide), place, reach) ? null : guide;
}
