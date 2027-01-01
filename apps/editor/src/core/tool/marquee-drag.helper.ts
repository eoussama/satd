import type { IPoint } from "@satd/viewport";

import type { ISelected } from "../types/selected.type.ts";
import type { IDragKeys, IToolDrag } from "../types/tool.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { repairSelection } from "../document/selection.helper.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { partByReach, readReach } from "../group/reach.helper.ts";
import { toSelected, toUnits, toUnitText } from "../group/unit.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { findInMarquee, toMarquee, toMarqueeTargets } from "../stage/marquee.helper.ts";



/**
 * @description
 * Begin to draw a rectangle with the pointer, which selects what it touches once the drag ends.
 *
 * - A group is selected as one by a TextDraw of it that is touched, as a click on that would select it.
 * - With Alt held it selects only what it encloses whole, a group with all that shows of it.
 * - With Shift, Control or Command held what was selected before stays selected with it. With Control or Command it is the TextDraws themselves
 *   that are selected, whatever groups they are in.
 *
 * What it would select is framed on the canvas as it is drawn, and is selected when the drag ends: the panels, which show
 * the properties and the rows of what is selected, have nothing to follow meanwhile.
 *
 * @param start - Where the pointer went down, in world units
 * @param previous - What was selected before the press
 * @returns The drag
 */
export function createMarqueeDrag(start: IPoint, previous: ISelected): IToolDrag {
  const { history, hidden, locked } = useDocumentStore.getState();
  const targets = toMarqueeTargets(history.present.state.textdraws, readScreenLayout(), id => hidden.has(id) || locked.has(id));
  const document = history.present.state;
  const parts = [false, true].map(isDeep => partByReach(targets.map(target => target.id), readReach(isDeep)));
  let next: ISelected = { selection: [], selectedGroups: [] };

  return {
    cursor: () => "",

    move(point: IPoint, keys: IDragKeys): void {
      const rect = toMarquee(start, point);
      const found = new Set(findInMarquee(targets, rect, keys.alt));
      const things = [...parts[keys.mod ? 1 : 0] ?? []].filter(([, ids]) => keys.alt ? ids.every(id => found.has(id)) : ids.some(id => found.has(id))).map(([thing]) => thing);
      const kept = keys.shift || keys.mod ? toUnits(document, previous) : [];
      const units = new Map([...kept, ...things].map(unit => [toUnitText(unit), unit]));

      next = repairSelection(toSelected(document, [...units.values()]), document);
      useToolStore.getState().show({
        kind: EDragKind.MARQUEE,
        marquee: { rect, ids: next.selection, groups: next.selectedGroups },
        guides: null,
        readout: t(keys.alt ? "tool.countEnclosed" : "tool.countTouched", { count: things.length }),
      });
    },

    end(): void {
      useDocumentStore.getState().select(next.selection, next.selectedGroups);
      useToolStore.getState().show(null);
    },

    cancel(): void {
      useDocumentStore.getState().select(previous.selection, previous.selectedGroups);
      useToolStore.getState().show(null);
    },
  };
}
