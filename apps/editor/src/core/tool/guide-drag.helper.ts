import type { TNullable } from "@eoussama/core";
import type { TAxis } from "@satd/snap";
import type { IPoint } from "@satd/viewport";

import type { IDragKeys, IToolDrag } from "../types/tool.type.ts";

import { EAxis } from "@satd/snap";
import { worldToScreen } from "@satd/viewport";
import { useGuideStore } from "../../state/guide.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { addGuide, changeGuide, deleteGuide } from "../guide/change.helper.ts";
import { findGuidePlace, isGuideLost } from "../guide/place.helper.ts";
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
 * - Let go of over the ruler it comes from, or off the canvas, a new one is not made and one that was there is deleted.
 *
 * @param axis - The axis it is on
 * @param id - The id of the guide, or null for a new one
 * @returns The drag
 */
export function createGuideDrag(axis: TAxis, id: TNullable<string>): IToolDrag {
  const read = createSnapping(new Set(), false);
  let place: TNullable<number> = null;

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
      const { position, guides } = findGuidePlace(axis, point, keys.mod ? null : read(), screen, camera);

      place = isLost ? null : position;
      useGuideStore.getState().show({ id, axis, position, isLost, pointer });
      useToolStore.getState().show({ kind: EDragKind.GUIDE, marquee: null, guides: isLost ? null : guides, readout: "" });
    },

    end(): void {
      settle();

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
