import type { TNullable } from "@eoussama/core";
import type { PointerEvent } from "react";

import type { ITrackDrag, ITrackDragOptions, ITrackPoint } from "../core/types/track.type.ts";

import { useRef } from "react";
import { asksForMenu } from "../core/utils/menu.ts";



/**
 * @description
 * Find the place of a track the pointer is at, as fractions of its width and its height.
 * A pointer off the track is at the nearest place on it, and a track with no size has one place, its corner.
 *
 * @param event - The pointer event, on the track
 * @returns The place on the track
 */
function locate(event: PointerEvent<HTMLElement>): ITrackPoint {
  const bounds = event.currentTarget.getBoundingClientRect();
  const x = bounds.width > 0 ? (event.clientX - bounds.left) / bounds.width : 0;
  const y = bounds.height > 0 ? (event.clientY - bounds.top) / bounds.height : 0;

  return { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
}

/**
 * @description
 * Drag over a track: a slider, or an area with two axes. A press of the main button begins the drag and tells
 * the place that is pressed, so that a click alone already picks. The track keeps the pointer until the button is released,
 * wherever the pointer goes meanwhile, and what the drag changed is one gesture for whoever listens.
 *
 * @param options - What the drag tells of
 * @returns The handlers to put on the track
 */
export function useTrackDrag<T extends HTMLElement>(options: ITrackDragOptions): ITrackDrag<T> {
  const pointerRef = useRef<TNullable<number>>(null);

  /**
   * @description
   * End the drag of the pointer that began it
   *
   * @param event - The pointer going up or being taken away
   * @param keep - Whether what the drag changed is kept
   */
  const end = (event: PointerEvent<T>, keep: boolean): void => {
    if (pointerRef.current === event.pointerId) {
      pointerRef.current = null;
      options.onEnd(keep);
    }
  };

  return {
    onPointerDown: (event) => {
      if (event.button !== 0 || asksForMenu(event) || pointerRef.current !== null) {
        return;
      }

      pointerRef.current = event.pointerId;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      options.onStart();
      options.onMove(locate(event));
    },
    onPointerMove: (event) => {
      if (pointerRef.current === event.pointerId) {
        options.onMove(locate(event));
      }
    },
    onPointerUp: event => end(event, true),
    onPointerCancel: event => end(event, false),
  };
}
