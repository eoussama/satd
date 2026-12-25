import type { IVector2 } from "@satd/model";
import type { TDirection } from "@satd/snap";

import type { TNudge } from "../enums/nudge.enum.ts";

import { EDirection } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { ENudge } from "../enums/nudge.enum.ts";
import { getPixelStep, shiftTextDraws } from "../move/move.helper.ts";
import { readMovable } from "../tool/subject.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";



/**
 * @description
 * How long the arrow keys have to rest for the next nudge to be a step of its own, in milliseconds
 */
export const NUDGE_PAUSE = 800;

/**
 * @description
 * Which way each direction goes on each axis
 */
const WAYS: Readonly<Record<TDirection, IVector2>> = {
  [EDirection.LEFT]: { x: -1, y: 0 },
  [EDirection.RIGHT]: { x: 1, y: 0 },
  [EDirection.UP]: { x: 0, y: -1 },
  [EDirection.DOWN]: { x: 0, y: 1 },
};

/**
 * @description
 * The run of nudges that goes on: what was nudged, when it last was, and which run it is
 */
let run: { readonly selection: ReadonlyArray<string>; readonly time: number; readonly count: number } = { selection: [], time: -Infinity, count: 0 };

/**
 * @description
 * Move the selected TextDraws a little with a key: by the nudge or the big nudge of the settings, or by a pixel of the target screen.
 * Those that are locked stay, and the others keep their distance from one another.
 * Nudges that follow one another without a rest are one step, whichever way each goes: a TextDraw that is nudged into place
 * is undone back to where it was, and not key by key.
 *
 * @param direction - Which way they go
 * @param amount - How far
 */
export function nudgeSelection(direction: TDirection, amount: TNudge): void {
  const { selection, change } = useDocumentStore.getState();
  const { nudge, bigNudge } = useSettingsStore.getState().settings.canvas;
  const movable = readMovable();
  const [first] = movable;
  const now = performance.now();
  const way = WAYS[direction];
  const unit = getUnitSize(useViewStore.getState().screen);

  if (first === undefined) {
    return;
  }

  const toOffset = (axis: keyof IVector2): number => {
    if (way[axis] === 0) {
      return 0;
    }

    return amount === ENudge.PIXEL ? getPixelStep(first.position[axis], way[axis], unit[axis]) : way[axis] * (amount === ENudge.BIG ? bigNudge : nudge);
  };

  const offset = { x: toOffset("x"), y: toOffset("y") };

  run = { selection, time: now, count: selection === run.selection && now - run.time < NUDGE_PAUSE ? run.count : run.count + 1 };
  change("Nudge", document => shiftTextDraws(document, movable.map(textdraw => textdraw.id), offset), `nudge-${run.count}`);
}
