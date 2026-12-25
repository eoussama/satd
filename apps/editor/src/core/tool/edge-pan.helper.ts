import type { TNullable } from "@eoussama/core";
import type { IPoint, ISize } from "@satd/viewport";

import { useViewStore } from "../../state/view.state.ts";
import { EDGE_BAND, EDGE_PULL, EDGE_SPEED_MAX, EDGE_STEP_MAX } from "../consts/stage.const.ts";
import { getRulerInsets } from "../view/camera.helper.ts";



/**
 * @description
 * What pans the canvas while a drag is held at the edge of the stage
 */
export interface IEdgePan {

  /**
   * @description
   * Take where the pointer of the drag is now. The canvas pans for as long as that is at an edge, though nothing else is heard of it.
   *
   * @param place - The place, in CSS pixels from the corner of the stage
   */
  readonly follow: (place: IPoint) => void;

  /**
   * @description
   * Stop panning: the drag is over
   */
  readonly stop: () => void;
}

/**
 * @description
 * Tell how far into the band along an edge of the stage a place is on an axis, or how far past the edge with the band counted in
 *
 * @param place - The place on the axis, in CSS pixels from the corner of the stage
 * @param start - Where what can be seen of the stage starts there, which is where a ruler ends
 * @param end - Where it ends
 * @returns The depth, below zero toward the start of the axis, and 0 for a place between the bands
 */
export function getEdgeDepth(place: number, start: number, end: number): number {
  // On a stage that is small the two bands leave as much between them as each of them is wide.
  const band = Math.min(EDGE_BAND, Math.max(0, end - start) / 3);

  if (place < start + band) {
    return place - start - band;
  }

  return place > end - band ? place - end + band : 0;
}

/**
 * @description
 * Tell how fast the canvas goes for a depth: the faster the further out the pointer is, up to as fast as can be followed
 *
 * @param depth - How far into the band or past the edge the pointer is
 * @returns The speed of the camera, in CSS pixels a second, below zero toward the start of the axis
 */
export function getEdgeSpeed(depth: number): number {
  return Math.sign(depth) * Math.min(EDGE_SPEED_MAX, Math.abs(depth) * EDGE_PULL);
}

/**
 * @description
 * Pan the canvas while the pointer of a drag is at an edge of the stage or past it, so that a drag can go on to what is not in view.
 *
 * - It goes the faster the further out the pointer is, and by the time that passes: a mouse that is held still pans as one that trembles.
 * - It changes the camera and nothing else. Whoever drags hears of that, and keeps what is dragged under the pointer.
 * - A drag that begins at an edge pans nothing there until the pointer has been away from the edge, or goes past it:
 *   what lies at the edge can be dragged a little without the canvas running off.
 *
 * It is made for one drag, and is to be stopped when the drag ends.
 *
 * @param start - Where the drag began, in CSS pixels from the corner of the stage
 * @returns What pans the canvas
 */
export function createEdgePan(start: IPoint): IEdgePan {
  let request: TNullable<number> = null;
  let last: TNullable<number> = null;
  let place = start;

  // Whether the pointer has been away from the edges of an axis since the drag began.
  const free = { x: false, y: false };

  /**
   * @description
   * Tell how fast the camera is to go now
   *
   * @returns The speed on each axis, in CSS pixels a second
   */
  const getSpeed = (): IPoint => {
    const { stage, options } = useViewStore.getState();
    const insets = getRulerInsets(options);

    const solve = (axis: "x" | "y", size: keyof ISize): number => {
      const depth = getEdgeDepth(place[axis], insets[axis], stage[size]);

      free[axis] ||= depth === 0;

      return free[axis] || place[axis] < insets[axis] || place[axis] > stage[size] ? getEdgeSpeed(depth) : 0;
    };

    return { x: solve("x", "width"), y: solve("y", "height") };
  };

  /**
   * @description
   * Pan by the time since the last frame, and ask for another for as long as the pointer is at an edge
   *
   * @param now - The time of the frame, in milliseconds
   */
  const step = (now: number): void => {
    const speed = getSpeed();

    request = null;

    if (speed.x === 0 && speed.y === 0) {
      last = null;

      return;
    }

    // A page that was held up for a moment goes on from where it was, and does not make up for it in one leap.
    const seconds = last === null ? 0 : Math.min(EDGE_STEP_MAX, now - last) / 1000;

    last = now;
    request = requestAnimationFrame(step);

    if (seconds > 0) {
      useViewStore.getState().panBy({ x: -speed.x * seconds, y: -speed.y * seconds });
    }
  };

  // Where the drag began counts too: a pointer that is quick is heard of next at the edge.
  getSpeed();

  return {
    follow(next: IPoint): void {
      place = next;

      const speed = getSpeed();

      if (request === null && (speed.x !== 0 || speed.y !== 0)) {
        request = requestAnimationFrame(step);
      }
    },

    stop(): void {
      if (request !== null) {
        cancelAnimationFrame(request);
        request = null;
      }

      last = null;
    },
  };
}
