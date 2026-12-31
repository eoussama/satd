import type { IPoint } from "@satd/viewport";

import type { IDragKeys, IToolDrag } from "../types/tool.type.ts";

import { worldToScreen } from "@satd/viewport";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DRAG_SLOP } from "../consts/stage.const.ts";
import { ZOOM_CURSORS } from "../consts/tool.const.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { toMarquee } from "../stage/marquee.helper.ts";
import { fitView } from "../view/camera.helper.ts";
import { formatZoom } from "../view/zoom.helper.ts";
import { noteToolUsed } from "./stage-tool.helper.ts";



/**
 * @description
 * Zoom a step where the tool that zooms is clicked: in, or out while Alt is held. What is under the pointer stays under it.
 *
 * @param place - Where it clicked, in CSS pixels from the corner of the stage
 * @param isOut - Whether Alt is held
 */
export function zoomAt(place: IPoint, isOut: boolean): void {
  const { zoomIn, zoomOut } = useViewStore.getState();

  (isOut ? zoomOut : zoomIn)(place);
  noteToolUsed();
}

/**
 * @description
 * Begin to draw a frame with the tool that zooms, which the view is filled with once the drag ends, with nothing left free around it but the rulers.
 * What is selected stays so, and the frame says the zoom it comes to. One that ends as small as a hand trembles is a click.
 *
 * @param start - Where the pointer went down, in world units
 * @returns The drag
 */
export function createZoomDrag(start: IPoint): IToolDrag {
  let last = start;
  let isOut = false;

  return {
    // Alt is for a click alone.
    cursor: () => ZOOM_CURSORS.in,

    move(point: IPoint, keys: IDragKeys): void {
      const { options, stage } = useViewStore.getState();
      const { selectedGroups, selection } = useDocumentStore.getState();
      const rect = toMarquee(start, point);

      last = point;
      isOut = keys.alt;
      useToolStore.getState().show({
        kind: EDragKind.ZOOM,
        marquee: { rect, ids: selection, groups: selectedGroups },
        guides: null,
        readout: formatZoom(fitView(rect, stage, options, 0).zoom),
      });
    },

    end(): void {
      const { camera, fit } = useViewStore.getState();
      const rect = toMarquee(start, last);

      useToolStore.getState().show(null);

      if (Math.hypot(rect.width, rect.height) * camera.zoom < DRAG_SLOP) {
        zoomAt(worldToScreen(camera, start), isOut);

        return;
      }

      fit(rect, 0);
      noteToolUsed();
    },

    cancel(): void {
      useToolStore.getState().show(null);
    },
  };
}
