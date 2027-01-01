import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import type { IDuplication } from "../types/duplication.type.ts";
import type { IDragKeys, IToolDrag } from "../types/tool.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { duplicateTextDraws } from "../document/document.helper.ts";
import { noteCopies } from "../document/repeat.helper.ts";
import { copyTraces } from "../document/trace.helper.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { findMove, shiftTextDraw, shiftTextDraws } from "../move/move.helper.ts";
import { tidyRect } from "../move/snapping.helper.ts";
import { toLead } from "../piece/lead.helper.ts";
import { settleCopies } from "../prefab/own.helper.ts";
import { getJointBounds } from "../textdraw/joint.helper.ts";
import { describeMove } from "./readout.helper.ts";
import { createSnapping, readMovable, readStep } from "./subject.helper.ts";



/**
 * @description
 * What the step of a drag that moves is called
 */
const MOVE_LABEL = t("tool.moveDrag.move");

/**
 * @description
 * What the step of a drag that leaves a copy behind is called
 */
const COPY_LABEL = t("tool.moveDrag.duplicate");

/**
 * @description
 * Begin to move the selected TextDraws with the pointer. It is one gesture, which becomes one step.
 *
 * - They catch on what is near, as the settings have it: the grid, the screen and the other TextDraws, by the rectangle around
 *   those of them that show. With Control or Command held they catch on nothing.
 * - With Shift held they keep to one axis.
 * - With Alt held a copy of them is dragged and they stay where they were. Alt can be pressed and let go of at any moment
 *   of the drag. The copies are what is selected then, and the ones left behind are something to catch on. Duplicated again,
 *   they go as far once more.
 *
 * @param start - Where the pointer took hold of them, in world units
 * @param leadId - The id of the TextDraw it took hold of
 * @returns The drag, or null when there is nothing to move
 */
export function createMoveDrag(start: IPoint, leadId: string): TNullable<IToolDrag> {
  const { history, hidden, selectedGroups } = useDocumentStore.getState();
  const origin = history.present.state;
  const movable = readMovable();
  const shown = movable.filter(textdraw => !hidden.has(textdraw.id));
  const held = shown.find(textdraw => textdraw.id === leadId) ?? shown[0];
  const lead = held === undefined ? undefined : toLead(shown, held, origin.groups);
  const layout = readScreenLayout();
  const bounds = getJointBounds(shown, layout, origin.groups);

  if (lead === undefined || bounds === null) {
    return null;
  }

  const ids = movable.map(textdraw => textdraw.id);
  const subject = { rect: tidyRect(bounds), lead };
  const copyIds = new Set<string>();
  const readMoved = createSnapping(new Set(ids));
  const readCopied = createSnapping(copyIds);
  let copying = false;
  let copied: TNullable<IDuplication> = null;
  let isPut = true;

  /**
   * @description
   * Make the copies the drag moves, once, however often Alt is pressed: they are the same copies each time.
   * Only what shows is copied, since a copy of a hidden TextDraw would show up from nowhere.
   *
   * @returns The document with the copies in it, right where the originals are, and their ids
   */
  const readCopies = (): IDuplication => {
    if (copied === null) {
      copied = duplicateTextDraws(origin, shown.map(textdraw => textdraw.id), [{ x: 0, y: 0 }], selectedGroups);
      copied.copies.forEach(id => copyIds.add(id));
      copyTraces(copied.document.textdraws.filter(textdraw => copyIds.has(textdraw.id)), copied.sources);
    }

    return copied;
  };

  /**
   * @description
   * Turn the drag into one that moves copies, or back into one that moves the originals
   *
   * @param next - Whether it moves copies
   */
  const setCopying = (next: boolean): void => {
    copying = next;
    useDocumentStore.getState().cancelGesture();
    useDocumentStore.getState().beginGesture(next ? COPY_LABEL : MOVE_LABEL);
  };

  useDocumentStore.getState().beginGesture(MOVE_LABEL);

  return {
    cursor: (keys: IDragKeys): string => keys.alt ? "copy" : "move",

    move(point: IPoint, keys: IDragKeys): void {
      if (keys.alt !== copying) {
        setCopying(keys.alt);
      }

      const delta = { x: point.x - start.x, y: point.y - start.y };
      const snapping = keys.mod ? null : (copying ? readCopied : readMoved)();
      const { offset, guides } = findMove(subject, delta, keys.shift, snapping, useViewStore.getState().screen, readStep());

      isPut = offset.x === 0 && offset.y === 0;

      if (copying) {
        const { document, copies, groups } = readCopies();

        // The drag began with none of them, so where a copy of a prefab stands is told from where it was made.
        useDocumentStore.getState().updateGesture(() => settleCopies(document, shiftTextDraws(document, copies, offset)), copies, groups);
      }
      else {
        useDocumentStore.getState().updateGesture(document => shiftTextDraws(document, ids, offset));
      }

      useToolStore.getState().show({ kind: EDragKind.MOVE, marquee: null, guides, readout: describeMove(shiftTextDraw(lead, offset), offset, shown.length) });
    },

    end(): void {
      // A copy let go of right where the original is would hide it, and nobody would know there are two.
      if (copying && isPut) {
        useDocumentStore.getState().cancelGesture();
      }
      else {
        useDocumentStore.getState().commitGesture();

        if (copying) {
          noteCopies(origin.textdraws, readCopies(), null);
        }
      }

      useToolStore.getState().show(null);
    },

    cancel(): void {
      useDocumentStore.getState().cancelGesture();
      useToolStore.getState().show(null);
    },
  };
}
