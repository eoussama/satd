import type { TNullable } from "@eoussama/core";

import type { IMovedGuide } from "../guide.type.ts";



/**
 * @description
 * The state of the guides on the canvas: which one is selected, which the pointer is over, and the one that is being moved.
 * The guides themselves are the document's (core/guide/keep.helper.ts). A guide is selected in place of the TextDraws and never along with them,
 * so that a key acts on one or the others.
 */
export interface IGuideState {

  /**
   * @description
   * The id of the guide that is selected, or null while none is
   */
  selected: TNullable<string>;

  /**
   * @description
   * The id of the guide a press would take where the pointer is, or null when it would take none
   */
  hovered: TNullable<string>;

  /**
   * @description
   * The guide that shows somewhere else than the document has it, or is not in the document yet, or null when there is none:
   * the one that is dragged, and the one whose place is being typed in the command menu
   */
  moved: TNullable<IMovedGuide>;

  /**
   * @description
   * Select a guide, in place of whatever was selected, or no guide. The TextDraws that are selected stay so when it is none.
   *
   * @param id - The id of the guide, or null for none
   */
  select: (id: TNullable<string>) => void;

  /**
   * @description
   * Take the guide a press would take where the pointer is. The one it already was tells no listener.
   *
   * @param id - The id of the guide, or null when it would take none
   */
  hover: (id: TNullable<string>) => void;

  /**
   * @description
   * Take where a guide shows that is being moved, or that none is anymore
   *
   * @param moved - The guide, or null once it is over
   */
  show: (moved: TNullable<IMovedGuide>) => void;
}
