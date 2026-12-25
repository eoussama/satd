import type { HTMLAttributes } from "react";

import type { TCommand } from "../enums/command.enum.ts";
import type { TSide } from "../enums/side.enum.ts";



/**
 * @description
 * How wide a panel can be, in CSS pixels
 */
export interface IPanelWidths {

  /**
   * @description
   * How wide it is until the user resizes it
   */
  readonly initial: number;

  /**
   * @description
   * The narrowest it can be made
   */
  readonly min: number;

  /**
   * @description
   * The widest it can be made
   */
  readonly max: number;
}

/**
 * @description
 * What a panel is, apart from how the user left it
 */
export interface IPanelInfo {

  /**
   * @description
   * What the panel is called, in its header
   */
  readonly title: string;

  /**
   * @description
   * The side of the stage the panel stands at. Its edge toward the stage is the one that is dragged to resize it.
   */
  readonly side: TSide;

  /**
   * @description
   * The id of the command that collapses the panel and opens it again
   */
  readonly command: TCommand;

  /**
   * @description
   * How wide it can be
   */
  readonly widths: IPanelWidths;
}

/**
 * @description
 * What the edge of a panel needs to resize it: with the pointer, by dragging, and with the keyboard
 */
export interface IPanelResize {

  /**
   * @description
   * Whether the edge is being dragged now
   */
  readonly dragging: boolean;

  /**
   * @description
   * The handlers to put on the edge. Dragging it resizes the panel and Escape takes the drag back,
   * the arrow keys resize it step by step, Home and End take it to its narrowest and its widest,
   * and a double click gives it its default width back.
   */
  readonly handlers: Pick<
    HTMLAttributes<HTMLElement>,
    "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onKeyDown" | "onDoubleClick"
  >;
}
