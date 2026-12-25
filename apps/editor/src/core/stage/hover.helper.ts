import type { IRect } from "@satd/snap";

import { screenToWorld } from "@satd/viewport";
import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { HOVER_SLACK } from "../consts/stage.const.ts";
import { getRulerInsets } from "../view/camera.helper.ts";
import { getUnitSize, worldToCanvas } from "../view/units.helper.ts";
import { findTextDrawAt } from "./hit.helper.ts";



/**
 * @description
 * Check if a place of the stage is under a ruler, which covers what the canvas shows there
 *
 * @param place - The place, in CSS pixels from the stage's top left corner
 * @param place.x - Its distance from the left of the stage
 * @param place.y - Its distance from the top of the stage
 * @param insets - How far the rulers reach into the stage along each axis
 * @param insets.x - How far the left ruler reaches
 * @param insets.y - How far the top ruler reaches
 * @returns True if a ruler covers the place, false otherwise
 */
function isUnderRuler(place: Pick<IRect, "x" | "y">, insets: Pick<IRect, "x" | "y">): boolean {
  return place.x < insets.x || place.y < insets.y;
}

/**
 * @description
 * Keep the hover store told of the TextDraw the pointer is over on the canvas, with no component in between.
 * It is found again whenever the pointer moves, and whenever what is under a pointer that has not moved may have changed:
 * the camera, the target screen, the rulers, the document, what is hidden or locked.
 * A hidden TextDraw is not found, since it is not there to point at, and neither is a locked one, which the pointer leaves alone.
 * While the pointer is off the stage the store is left to whoever else tells it, the list of layers:
 * it is only told that the pointer is over nothing once, when the pointer leaves.
 *
 * @returns Stops the listening
 */
export function trackHover(): () => void {
  let over = false;

  /**
   * @description
   * Find the TextDraw under the pointer and tell the hover store
   */
  const update = (): void => {
    const { position } = useCursorStore.getState();

    if (position === null) {
      if (over) {
        over = false;
        useHoverStore.getState().hover(null);
      }

      return;
    }

    const { camera, screen, options } = useViewStore.getState();
    const { history, hidden, locked } = useDocumentStore.getState();
    const unit = getUnitSize(screen);
    const slack = { x: HOVER_SLACK / (unit.x * camera.zoom), y: HOVER_SLACK / (unit.y * camera.zoom) };
    const point = worldToCanvas(screenToWorld(camera, position), screen);
    const found = isUnderRuler(position, getRulerInsets(options))
      ? null
      : findTextDrawAt(history.present.state.textdraws, point, slack, textdraw => hidden.has(textdraw.id) || locked.has(textdraw.id));

    over = true;
    useHoverStore.getState().hover(found?.id ?? null);
  };

  const unsubscribes = [
    useCursorStore.subscribe(update),
    useViewStore.subscribe(update),
    useDocumentStore.subscribe(update),
  ];

  return () => unsubscribes.forEach(unsubscribe => unsubscribe());
}
