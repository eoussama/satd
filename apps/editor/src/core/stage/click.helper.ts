import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import { useDocumentStore } from "../../state/document.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { getRulerInsets } from "../view/camera.helper.ts";



/**
 * @description
 * The mouse button a browser numbers 0: the main one, the left for most
 */
const MAIN_BUTTON = 0;

/**
 * @description
 * How far the pointer may go between the press and the release of a click, in CSS pixels.
 * A hand moves the mouse a little as it clicks.
 */
const CLICK_SLOP = 4;

/**
 * @description
 * Select with a click on the canvas: the TextDraw under the pointer, or nothing where there is none.
 * With nothing selected the properties panel shows those of the document, the screen and what is behind the TextDraws,
 * so a click on the background is the way to them.
 * What is under the pointer is what the hover store says, so a hidden or a locked TextDraw is clicked through.
 * A press that pans is no click: the navigation has captured its pointer by then, for which it has to be attached first.
 *
 * @param container - The stage
 * @returns Stops the listening
 */
export function trackClicks(container: HTMLElement): () => void {
  let press: TNullable<IPoint & { readonly pointer: number }> = null;

  /**
   * @description
   * Remember where the main button went down on what the canvas shows
   *
   * @param event - The pointer going down
   */
  const onPointerDown = (event: PointerEvent): void => {
    const bounds = container.getBoundingClientRect();
    const insets = getRulerInsets(useViewStore.getState().options);
    const isOnRuler = event.clientX - bounds.x < insets.x || event.clientY - bounds.y < insets.y;

    press = event.button === MAIN_BUTTON && event.pointerType !== "touch" && !isOnRuler && !container.hasPointerCapture(event.pointerId)
      ? { pointer: event.pointerId, x: event.clientX, y: event.clientY }
      : null;
  };

  /**
   * @description
   * Select what is under the pointer when it comes up where it went down
   *
   * @param event - The pointer going up
   */
  const onPointerUp = (event: PointerEvent): void => {
    if (press?.pointer === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) <= CLICK_SLOP) {
      const { id } = useHoverStore.getState();

      useDocumentStore.getState().select(id === null ? [] : [id]);
    }

    press = null;
  };

  container.addEventListener("pointerdown", onPointerDown);
  container.addEventListener("pointerup", onPointerUp);

  return () => {
    container.removeEventListener("pointerdown", onPointerDown);
    container.removeEventListener("pointerup", onPointerUp);
  };
}
