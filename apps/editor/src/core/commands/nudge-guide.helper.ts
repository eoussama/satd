import type { TNullable } from "@eoussama/core";
import type { IGuide, TDirection } from "@satd/snap";

import type { TNudge } from "../enums/nudge.enum.ts";

import { EAxis, EDirection } from "@satd/snap";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DRAG_TOLERANCE } from "../consts/drag.const.ts";
import { ENudge } from "../enums/nudge.enum.ts";
import { changeGuide, readSelectedGuide } from "../guide/change.helper.ts";
import { getNextPixel } from "../move/move.helper.ts";
import { toNeat } from "../textdraw/neat.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { NUDGE_PAUSE } from "./nudge.helper.ts";



/**
 * @description
 * Which axis each direction goes along, and which way
 */
const WAYS = {
  [EDirection.LEFT]: [EAxis.X, -1],
  [EDirection.RIGHT]: [EAxis.X, 1],
  [EDirection.UP]: [EAxis.Y, -1],
  [EDirection.DOWN]: [EAxis.Y, 1],
} as const;

/**
 * @description
 * How near two places are for the noise of floats to be all that tells them apart, in canvas units
 */
const NOISE = 1e-6;

/**
 * @description
 * The run of nudges that goes on: the guide as the last one left it, when that was, and which run it is
 */
let run: { readonly guide: TNullable<IGuide>; readonly time: number; readonly count: number } = { guide: null, time: -Infinity, count: 0 };

/**
 * @description
 * Find the guide a key moves one way: the one that is selected, along its own axis. An upright one goes left and right, and no way else.
 *
 * @param direction - Which way
 * @returns The guide, or null when none is selected or that one does not go there
 */
export function findNudged(direction: TDirection): TNullable<IGuide> {
  const guide = readSelectedGuide();

  return guide?.axis === WAYS[direction][0] ? guide : null;
}

/**
 * @description
 * Move the selected guide a little with a key, by as much as a TextDraw goes: by the nudge or the big nudge of the settings,
 * or by a pixel of the target screen. Nudges of one guide that follow one another without a rest are one step. What is done to the guide in between,
 * or to another one, ends the run, so that an undo takes back what the keys did and nothing else.
 *
 * @param direction - Which way it goes
 * @param amount - How far
 */
export function nudgeGuide(direction: TDirection, amount: TNudge): void {
  const guide = findNudged(direction);
  const now = performance.now();

  if (guide === null) {
    return;
  }

  const [axis, way] = WAYS[direction];
  const { nudge, bigNudge } = useSettingsStore.getState().settings.canvas;
  const unit = getUnitSize(useViewStore.getState().screen)[axis];
  const position = amount === ENudge.PIXEL
    ? toNeat(getNextPixel(guide.position, way, unit), DRAG_TOLERANCE / unit)
    : toNeat(guide.position + way * (amount === ENudge.BIG ? bigNudge : nudge), NOISE);
  const count = guide === run.guide && now - run.time < NUDGE_PAUSE ? run.count : run.count + 1;

  changeGuide(guide.id, position, `guide-nudge-${count}`);
  run = { guide: readSelectedGuide(), time: now, count };
}
