import type { HTMLAttributes } from "react";

import type { TCommand } from "../enums/command.enum.ts";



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
   * What the handle is called that it is resized with
   */
  readonly resize: string;

  /**
   * @description
   * What its width is called
   */
  readonly width: string;

  /**
   * @description
   * How wide it can be
   */
  readonly widths: IPanelWidths;
}

/**
 * @description
 * What a half of the side panel is, apart from how the user left it
 */
export interface IHalfInfo {

  /**
   * @description
   * What the half is called
   */
  readonly title: string;

  /**
   * @description
   * The id of the command that collapses the half and opens it again
   */
  readonly command: TCommand;
}

/**
 * @description
 * What the edge of a panel, or the line between the halves of the side panel, needs to be moved: with the pointer, by dragging, and with the keyboard
 */
export interface IPanelResize {

  /**
   * @description
   * Whether the edge is being dragged now
   */
  readonly dragging: boolean;

  /**
   * @description
   * The handlers to put on the edge. Dragging it resizes what it is of and Escape takes the drag back,
   * the arrow keys resize it step by step, Home and End take it as far as it goes,
   * and a double click puts it back where it was at first.
   */
  readonly handlers: Pick<
    HTMLAttributes<HTMLElement>,
    "onMouseDown" | "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onKeyDown" | "onDoubleClick"
  >;
}
