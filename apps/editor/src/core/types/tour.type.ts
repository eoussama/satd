import type { IRect } from "@satd/viewport";



/**
 * @description
 * What a step of the tour points at, and what it says of that
 */
export interface ITourPointer {

  /**
   * @description
   * What the parts of the editor it points at say of themselves with `data-tour`. The frame is around all of those that are in view.
   */
  readonly target: string;

  /**
   * @description
   * What is said of it, in a sentence or two
   */
  readonly text: string;
}

/**
 * @description
 * A step of the tour: a card beside a part of the editor, which has a frame around it
 */
export interface ITourStep extends ITourPointer {

  /**
   * @description
   * What is done with that part, in a few words
   */
  readonly title: string;

  /**
   * @description
   * The side of the frame the card lies at, by where a line of the language starts and ends
   */
  readonly side: "bottom" | "inline-end" | "inline-start";

  /**
   * @description
   * What it points at in place of that while none of it is in view, as while the side panel is closed. It has something else in no other step.
   */
  readonly otherwise?: ITourPointer;

  /**
   * @description
   * What is said after the text of the shortcut of the command menu, with TOUR_KEYS where the shortcut stands. It is left out where the user took the shortcut away.
   */
  readonly keys?: string;
}

/**
 * @description
 * Where a step of the tour is on the page
 */
export interface ITourPlace {

  /**
   * @description
   * What it points at there
   */
  readonly pointer: ITourPointer;

  /**
   * @description
   * The frame around it, in CSS pixels of the window
   */
  readonly frame: IRect;
}
