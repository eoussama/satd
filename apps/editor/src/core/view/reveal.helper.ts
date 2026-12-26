import type { IRect } from "@satd/viewport";

import { worldToScreenRect } from "@satd/viewport";

import { useViewStore } from "../../state/view.state.ts";
import { FIT_PADDING } from "../consts/view.const.ts";
import { getRulerInsets } from "./camera.helper.ts";



/**
 * @description
 * Bring a rectangle of the world into view, moving what is looked at no more than it takes: not at all when all of it shows,
 * across the canvas when it would show at the zoom there is, and closer or further away only when it would not.
 *
 * @param rect - The rectangle, in world units
 */
export function revealRect(rect: IRect): void {
  const { camera, stage, options, panBy, fit } = useViewStore.getState();
  const insets = getRulerInsets(options);
  const { x, y, width, height } = worldToScreenRect(camera, rect);
  const room = { width: stage.width - insets.x, height: stage.height - insets.y };

  if (room.width <= 0 || room.height <= 0) {
    return;
  }

  if (x >= insets.x && y >= insets.y && x + width <= stage.width && y + height <= stage.height) {
    return;
  }

  if (width > room.width - 2 * FIT_PADDING || height > room.height - 2 * FIT_PADDING) {
    fit(rect);

    return;
  }

  panBy({ x: insets.x + (room.width - width) / 2 - x, y: insets.y + (room.height - height) / 2 - y });
}
