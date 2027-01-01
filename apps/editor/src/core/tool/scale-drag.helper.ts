import type { TNullable } from "@eoussama/core";
import type { THandle } from "@satd/snap";
import type { IPoint } from "@satd/viewport";

import type { IDragKeys, IToolDrag } from "../types/tool.type.ts";

import { t } from "@satd/language";
import { EAxis, HANDLE_SIDES } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { tidyRect } from "../move/snapping.helper.ts";
import { areRings } from "../piece/read.helper.ts";
import { noteScaled } from "../prefab/scale.helper.ts";
import { editTextDraws } from "../properties/edit.helper.ts";
import { getGroupMargin, readScaled, scaleTextDraw, settleGroup, toScale } from "../resize/scale.helper.ts";
import { HANDLE_CURSORS } from "../stage/handle.helper.ts";
import { listFraming } from "../textdraw/joint.helper.ts";
import { worldToCanvasRect } from "../view/units.helper.ts";
import { dragRect, showLines } from "./edge.helper.ts";
import { describeScale } from "./readout.helper.ts";
import { createSnapping, readHandled, readMovable, readStep } from "./subject.helper.ts";



/**
 * @description
 * How far the lines a drag of several TextDraws catches on are from where the edges are seen: they are the same place
 */
const NOWHERE: IPoint = { x: 0, y: 0 };

/**
 * @description
 * Begin to scale the selected TextDraws together by one of the handles around them. It is one gesture, which becomes one step.
 * Each is scaled from what it was when the drag began, so a drag that comes back leaves all of them as they were.
 *
 * - The frame around them follows the pointer, and its dragged edges catch on what is near, as the settings have it.
 *   With Control or Command held they catch on nothing.
 * - With Shift held both axes are scaled alike, by a handle on a side as well. A ring that is ready-made is always scaled so.
 * - With Alt held the middle of the frame stays where it is, and all of its edges move.
 * - A hidden one that is selected is scaled along, so that it is where it should be once it is shown again, and a locked one is not.
 *
 * @param start - Where the pointer took the handle, in world units
 * @param handle - The handle
 * @returns The drag, or null when there are no several TextDraws with handles around them
 */
export function createScaleDrag(start: IPoint, handle: THandle): TNullable<IToolDrag> {
  const handled = readHandled();

  if (handled === null || !handled.isScaled) {
    return null;
  }

  const layout = readScreenLayout();
  const group = tidyRect(handled.rect);
  const scaled = new Map(readMovable().map(textdraw => [textdraw.id, readScaled(textdraw, layout)]));
  const ids = [...scaled.keys()];
  const { state } = useDocumentStore.getState().history.present;
  const shown = listFraming(handled.textdraws, state.groups).flatMap(textdraw => scaled.get(textdraw.id) ?? []);
  const sides = HANDLE_SIDES[handle];
  const margin = { x: getGroupMargin(shown, EAxis.X, sides.x), y: getGroupMargin(shown, EAxis.Y, sides.y) };
  const read = createSnapping(new Set(ids));
  // A ring stays one, whichever handle it is resized by.
  const isRing = areRings(state, handled.textdraws);

  useDocumentStore.getState().beginGesture(t("tool.scaleDrag.resize"));

  return {
    cursor: () => HANDLE_CURSORS[handle],

    move(point: IPoint, keys: IDragKeys): void {
      const { data, screen } = readScreenLayout();
      const context = { data, screen, step: readStep() };
      const delta = { x: point.x - start.x, y: point.y - start.y };

      // Back where the pointer took the handle nothing is changed, and nothing catches.
      const snapping = keys.mod || (delta.x === 0 && delta.y === 0) ? null : read();
      const { rect, lines } = dragRect(group, handle, delta, keys.shift || isRing, keys.alt, snapping);
      const isOn = (axis: keyof IPoint): boolean => sides[axis] !== 0 && ((snapping?.options.grid?.size[axis] ?? 0) > 0 || lines.some(line => line.axis === axis));
      const change = { handle, rect, keepRatio: keys.shift || isRing, fromCenter: keys.alt, caught: { x: isOn(EAxis.X), y: isOn(EAxis.Y) } };
      const scale = toScale(shown, group, settleGroup(group, change, margin, context));

      useDocumentStore.getState().updateGesture(document => noteScaled(editTextDraws(document, ids, (textdraw) => {
        const before = scaled.get(textdraw.id);

        return before === undefined ? textdraw : scaleTextDraw(before, scale, context);
      }), ids, scale, screen));

      const around = readHandled()?.rect ?? group;

      useToolStore.getState().show({
        kind: EDragKind.RESIZE,
        marquee: null,
        guides: lines.length === 0 ? null : { lines: showLines(lines, NOWHERE, around), gaps: [] },
        readout: describeScale(worldToCanvasRect(around, screen)),
      });
    },

    end(): void {
      useDocumentStore.getState().commitGesture();
      useToolStore.getState().show(null);
    },

    cancel(): void {
      useDocumentStore.getState().cancelGesture();
      useToolStore.getState().show(null);
    },
  };
}
