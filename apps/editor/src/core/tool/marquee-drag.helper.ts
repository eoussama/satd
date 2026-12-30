import type { IPoint } from "@satd/viewport";

import type { IDragKeys, IToolDrag } from "../types/tool.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { findInMarquee, toMarquee, toMarqueeTargets } from "../stage/marquee.helper.ts";



/**
 * @description
 * Begin to draw a rectangle with the pointer, which selects what it touches once the drag ends.
 *
 * - With Alt held it selects only what it encloses whole.
 * - With Shift, Control or Command held what was selected before stays selected with it.
 *
 * What it would select is framed on the canvas as it is drawn, and is selected when the drag ends: the panels, which show
 * the properties and the rows of what is selected, have nothing to follow meanwhile.
 *
 * @param start - Where the pointer went down, in world units
 * @param previous - The ids that were selected before the press
 * @returns The drag
 */
export function createMarqueeDrag(start: IPoint, previous: ReadonlyArray<string>): IToolDrag {
  const { history, hidden, locked } = useDocumentStore.getState();
  const targets = toMarqueeTargets(history.present.state.textdraws, readScreenLayout(), id => hidden.has(id) || locked.has(id));
  let ids: ReadonlyArray<string> = [];

  return {
    cursor: () => "",

    move(point: IPoint, keys: IDragKeys): void {
      const rect = toMarquee(start, point);
      const found = findInMarquee(targets, rect, keys.alt);

      ids = keys.shift || keys.mod ? [...new Set([...previous, ...found])] : found;
      useToolStore.getState().show({ kind: EDragKind.MARQUEE, marquee: { rect, ids }, guides: null, readout: `${found.length} ${keys.alt ? "enclosed" : "touched"}` });
    },

    end(): void {
      useDocumentStore.getState().select(ids);
      useToolStore.getState().show(null);
    },

    cancel(): void {
      useDocumentStore.getState().select(previous);
      useToolStore.getState().show(null);
    },
  };
}
