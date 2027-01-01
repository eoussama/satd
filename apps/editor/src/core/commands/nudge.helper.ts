import type { TNullable } from "@eoussama/core";
import type { ITextDraw, IVector2 } from "@satd/model";
import type { TDirection } from "@satd/snap";

import type { TNudge } from "../enums/nudge.enum.ts";

import { t } from "@satd/language";
import { EDirection } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DRAG_TOLERANCE } from "../consts/drag.const.ts";
import { ENudge } from "../enums/nudge.enum.ts";
import { getNextPixel, shiftTextDraws } from "../move/move.helper.ts";
import { toLead } from "../piece/lead.helper.ts";
import { toNeat } from "../textdraw/neat.helper.ts";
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
 * The first of the TextDraws that were nudged last, as the nudge left it, and where it is before its position was made to read well.
 * The next nudge goes on from there: the little that is lost on each position would add up otherwise,
 * and as many pixels back would not bring it home.
 */
let nudged: TNullable<{ readonly textdraw: ITextDraw; readonly place: IVector2 }> = null;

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
  const [topmost] = movable;
  const now = performance.now();
  const way = WAYS[direction];
  const unit = getUnitSize(useViewStore.getState().screen);

  if (topmost === undefined) {
    return;
  }

  const first = toLead(movable, topmost, useDocumentStore.getState().history.present.state.groups);
  // What was edited, dragged or undone since is another TextDraw, and is where its position says.
  const from = nudged?.textdraw === topmost ? nudged.place : first.position;

  const toNext = (axis: keyof IVector2): readonly [place: number, offset: number] => {
    if (way[axis] === 0) {
      return [from[axis], 0];
    }

    if (amount === ENudge.PIXEL) {
      const place = getNextPixel(from[axis], way[axis], unit[axis]);

      return [place, toNeat(place, DRAG_TOLERANCE / unit[axis]) - first.position[axis]];
    }

    const distance = way[axis] * (amount === ENudge.BIG ? bigNudge : nudge);

    return [from[axis] + distance, distance];
  };

  const [x, across] = toNext("x");
  const [y, down] = toNext("y");

  run = { selection, time: now, count: selection === run.selection && now - run.time < NUDGE_PAUSE ? run.count : run.count + 1 };
  change(t("commands.nudge.nudge"), document => shiftTextDraws(document, movable.map(textdraw => textdraw.id), { x: across, y: down }), `nudge-${run.count}`);

  const moved = useDocumentStore.getState().history.present.state.textdraws.find(textdraw => textdraw.id === topmost.id);

  nudged = moved === undefined ? null : { textdraw: moved, place: { x, y } };
}
