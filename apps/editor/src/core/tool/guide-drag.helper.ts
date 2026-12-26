import type { TNullable } from "@eoussama/core";
import type { IGuide, TAxis } from "@satd/snap";
import type { IPoint } from "@satd/viewport";

import type { IDragKeys, IToolDrag } from "../types/tool.type.ts";

import { EAxis } from "@satd/snap";
import { worldToScreen } from "@satd/viewport";
import { useGuideStore } from "../../state/guide.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DRAG_SLOP } from "../consts/stage.const.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { addGuide, changeGuide, deleteGuide, readGuideList } from "../guide/change.helper.ts";
import { findGuide } from "../guide/guide.helper.ts";
import { findGuidePlace, isGuideLost } from "../guide/place.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { createSnapping } from "./subject.helper.ts";



/**
 * @description
 * The cursor of a guide on each axis, which is the one of the way it is dragged
 */
export const GUIDE_CURSORS: Readonly<Record<TAxis, string>> = {
  [EAxis.X]: "ew-resize",
  [EAxis.Y]: "ns-resize",
};

/**
 * @description
 * Begin to move a guide with the pointer, or to pull a new one out of a ruler.
 * The document has it where it was, or not at all, until it is let go of: the drag shows it and changes nothing.
 *
 * - It catches on what is near, as the settings have it, and on whole units. With Control or Command held it catches on nothing.
 * - One that was there goes as far as the pointer does from where it was taken, which can be beside its line. It stays right where it is
 *   until the pointer has gone some way across it: a drag along a guide does not move it.
 * - Let go of over the ruler it comes from, or off the canvas, a new one is not made and one that was there is deleted.
 * - Once another project is opened, or the guide is gone, the drag does nothing anymore.
 *
 * @param start - Where the pointer pressed, in world units
 * @param axis - The axis it is on
 * @param guide - The guide, or null for a new one
 * @returns The drag
 */
export function createGuideDrag(start: IPoint, axis: TAxis, guide: TNullable<IGuide>): IToolDrag {
  const read = createSnapping(new Set(), false);
  const project = useProjectStore.getState().id;
  const id = guide?.id ?? null;
  const beside = guide === null ? 0 : guide.position * getUnitSize(useViewStore.getState().screen)[axis] - start[axis];
  let isLoose = guide === null;
  let place: TNullable<number> = null;

  /**
   * @description
   * Check if what is dragged has no place anymore in what is edited now
   *
   * @returns True if it has none, false otherwise
   */
  const isOver = (): boolean => useProjectStore.getState().id !== project || (id !== null && findGuide(readGuideList(), id) === null);

  /**
   * @description
   * Show the guides as the document has them
   */
  const settle = (): void => {
    useGuideStore.getState().show(null);
    useToolStore.getState().show(null);
  };

  return {
    cursor: () => GUIDE_CURSORS[axis],

    move(point: IPoint, keys: IDragKeys): void {
      const { camera, options, screen, stage } = useViewStore.getState();
      const pointer = worldToScreen(camera, point);
      const isLost = isGuideLost(axis, pointer, stage, options);

      if (isOver()) {
        settle();

        return;
      }

      isLoose ||= Math.abs(point[axis] - start[axis]) * camera.zoom >= DRAG_SLOP;

      const { position, guides } = guide !== null && !isLoose
        ? { position: guide.position, guides: null }
        : findGuidePlace(axis, { ...point, [axis]: point[axis] + beside }, keys.mod ? null : read(), screen, camera);

      place = isLost ? null : position;
      useGuideStore.getState().show({ id, axis, position, isLost, pointer });
      useToolStore.getState().show({ kind: EDragKind.GUIDE, marquee: null, guides: isLost ? null : guides, readout: "" });
    },

    end(): void {
      settle();

      if (isOver()) {
        return;
      }

      if (place === null) {
        if (id !== null) {
          deleteGuide(id);
        }
      }
      else if (id === null) {
        addGuide(axis, place);
      }
      else {
        changeGuide(id, place);
      }
    },

    cancel: settle,
  };
}
