import type { PointerEvent } from "react";



/**
 * @description
 * A place on a track, as fractions of its width and its height: (0, 0) is its top left corner and (1, 1) its bottom right one
 */
export interface ITrackPoint {

  /**
   * @description
   * How far across the track the place is, from 0 at its left to 1 at its right
   */
  readonly x: number;

  /**
   * @description
   * How far down the track the place is, from 0 at its top to 1 at its bottom
   */
  readonly y: number;
}

/**
 * @description
 * What a drag over a track tells of
 */
export interface ITrackDragOptions {

  /**
   * @description
   * Called when a drag begins, before the first place is told
   */
  readonly onStart: () => void;

  /**
   * @description
   * Called with the place the pointer is at, when the drag begins and as it moves on. A pointer off the track is told as the nearest place on it.
   *
   * @param point - The place on the track
   */
  readonly onMove: (point: ITrackPoint) => void;

  /**
   * @description
   * Called when the drag ends
   *
   * @param keep - Whether what it changed is kept, which it is not when the pointer is taken away
   */
  readonly onEnd: (keep: boolean) => void;
}

/**
 * @description
 * The handlers to put on a track for it to be dragged over
 */
export interface ITrackDrag<T extends HTMLElement> {

  /**
   * @description
   * Begins a drag when the main button goes down on the track
   */
  readonly onPointerDown: (event: PointerEvent<T>) => void;

  /**
   * @description
   * Moves the drag on
   */
  readonly onPointerMove: (event: PointerEvent<T>) => void;

  /**
   * @description
   * Ends the drag and keeps what it changed
   */
  readonly onPointerUp: (event: PointerEvent<T>) => void;

  /**
   * @description
   * Ends the drag and gives up what it changed
   */
  readonly onPointerCancel: (event: PointerEvent<T>) => void;
}
