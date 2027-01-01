import type { TNullable } from "@eoussama/core";
import type { TDirection, THandle } from "@satd/snap";

import type { TNudge } from "../enums/nudge.enum.ts";
import type { IHandled } from "../types/handled.type.ts";

import { t } from "@satd/language";
import { EDirection, EHandle, HANDLE_SIDES } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { ENudge } from "../enums/nudge.enum.ts";
import { createResizeDrag } from "../tool/resize-drag.helper.ts";
import { createScaleDrag } from "../tool/scale-drag.helper.ts";
import { readHandled, readStep } from "../tool/subject.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { NUDGE_PAUSE } from "./nudge.helper.ts";



/**
 * @description
 * Where a pointer would take a handle, which is counted from: it is only how far it is dragged that matters
 */
const START = { x: 0, y: 0 } as const;

/**
 * @description
 * What each way of resizing is: along which axis, whether it grows, and the handles that do it, the one that leaves the place alone first
 */
const FORMS: Readonly<Record<TDirection, { readonly axis: "x" | "y"; readonly grows: boolean; readonly handles: ReadonlyArray<THandle> }>> = {
  [EDirection.RIGHT]: { axis: "x", grows: true, handles: [EHandle.RIGHT, EHandle.LEFT] },
  [EDirection.LEFT]: { axis: "x", grows: false, handles: [EHandle.RIGHT, EHandle.LEFT] },
  [EDirection.DOWN]: { axis: "y", grows: true, handles: [EHandle.BOTTOM, EHandle.TOP] },
  [EDirection.UP]: { axis: "y", grows: false, handles: [EHandle.BOTTOM, EHandle.TOP] },
};

/**
 * @description
 * The run of resizes that goes on: what was resized, when it last was, and which run it is
 */
let run: { readonly selection: ReadonlyArray<string>; readonly time: number; readonly count: number } = { selection: [], time: -Infinity, count: 0 };

/**
 * @description
 * Find the handle that resizes something along the axis of a direction
 *
 * @param handled - What has the handles, or null when nothing has
 * @param direction - The way the far edge moves
 * @returns The handle, or null when the game leaves nothing to change along that axis
 */
function findHandle(handled: TNullable<IHandled>, direction: TDirection): TNullable<THandle> {
  return FORMS[direction].handles.find(handle => handled?.handles.includes(handle)) ?? null;
}

/**
 * @description
 * Check if what is selected can be made larger or smaller along the axis of a direction
 *
 * @param direction - The way the far edge would move
 * @returns True if a handle on the canvas would do it, false otherwise
 */
export function canResize(direction: TDirection): boolean {
  return findHandle(readHandled(), direction) !== null;
}

/**
 * @description
 * Resize what is selected a little with a key, by the nudge or the big nudge of the settings, with the edge going the way of the arrow.
 * It is done with the handle a pointer would take, so both change the same numbers of a TextDraw and round them alike. Several are scaled together.
 * Nothing is made smaller than a canvas unit. Resizes that follow one another without a rest are one step.
 *
 * @param direction - The way the far edge moves: right and down make it larger
 * @param amount - How far
 */
export function resizeSelection(direction: TDirection, amount: TNudge): void {
  const { selection } = useDocumentStore.getState();
  const { nudge, bigNudge } = useSettingsStore.getState().settings.canvas;
  const { axis, grows } = FORMS[direction];
  const handled = readHandled();
  const handle = findHandle(handled, direction);
  const unit = getUnitSize(useViewStore.getState().screen)[axis];
  const room = (axis === "x" ? handled?.rect.width : handled?.rect.height) ?? 0;

  // Where sizes are rounded, less than a step would be rounded away again.
  const wanted = Math.max(amount === ENudge.BIG ? bigNudge : nudge, readStep() ?? 0) * unit;
  const distance = grows ? wanted : Math.min(wanted, room - unit);
  const drag = handle === null || distance <= 0 ? null : createResizeDrag(START, handle) ?? createScaleDrag(START, handle);

  if (handle === null || drag === null) {
    return;
  }

  const delta = distance * (grows ? 1 : -1) * HANDLE_SIDES[handle][axis];
  const now = performance.now();

  drag.move({ x: axis === "x" ? delta : 0, y: axis === "y" ? delta : 0 }, { shift: false, alt: false, mod: true });

  const resized = useDocumentStore.getState().history.present.state;

  // A drag is a step of its own. This one is taken back, and what it made is one more part of the run.
  drag.cancel();
  run = { selection, time: now, count: selection === run.selection && now - run.time < NUDGE_PAUSE ? run.count : run.count + 1 };
  useDocumentStore.getState().change(t("commands.resize.resize"), () => resized, `resize-${run.count}`);
}
