import type { TNullable } from "@eoussama/core";
import type { THandle } from "@satd/snap";

import type { IDragView } from "../tool.type.ts";



/**
 * @description
 * The state of the pointer on the canvas: what a press would do where it is, and the drag that goes on.
 * Only what draws the stage reads it, so no component renders as it changes.
 */
export interface IToolState {

  /**
   * @description
   * The cursor that says what a press would do where the pointer is, as CSS names it, or an empty text for the usual one
   */
  cursor: string;

  /**
   * @description
   * The handle the pointer is over, or null while it is over none
   */
  handle: TNullable<THandle>;

  /**
   * @description
   * What the drag that goes on shows, or null while there is none
   */
  drag: TNullable<IDragView>;

  /**
   * @description
   * Take what a press would do where the pointer is now. What it already was tells no listener.
   *
   * @param cursor - The cursor that says it
   * @param handle - The handle the pointer is over, or null
   */
  point: (cursor: string, handle: TNullable<THandle>) => void;

  /**
   * @description
   * Take what a drag shows now, or that it is over
   *
   * @param drag - What it shows, or null once it is over
   */
  show: (drag: TNullable<IDragView>) => void;
}
