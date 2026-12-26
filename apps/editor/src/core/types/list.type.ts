import type { TNullable } from "@eoussama/core";
import type { RefObject } from "react";



/**
 * @description
 * The rows of a long list that are rendered: the ones in view, and a few on either side of them
 */
export interface IListWindow {

  /**
   * @description
   * The first row that is rendered, counted from 0
   */
  readonly start: number;

  /**
   * @description
   * The row after the last that is rendered
   */
  readonly end: number;
}

/**
 * @description
 * What a list that renders only the rows in view is built from
 */
export interface IVirtualList<T extends HTMLElement> {

  /**
   * @description
   * The ref to put on the element that scrolls
   */
  readonly ref: RefObject<TNullable<T>>;

  /**
   * @description
   * The rows to render
   */
  readonly window: IListWindow;

  /**
   * @description
   * How tall all the rows are together, in CSS pixels, which is how tall what scrolls has to be
   */
  readonly height: number;

  /**
   * @description
   * Scroll just as far as it takes to bring a row into view, and not at all when it is in view
   *
   * @param index - The row, counted from 0
   */
  readonly reveal: (index: number) => void;

  /**
   * @description
   * Scroll to where the list was scrolled to before, with the rows that are in view there rendered at once
   *
   * @param top - How far down it was scrolled, in CSS pixels
   */
  readonly restore: (top: number) => void;
}

/**
 * @description
 * What a grid that renders only the rows of tiles in view is built from
 */
export interface IVirtualGrid<T extends HTMLElement> extends IVirtualList<T> {

  /**
   * @description
   * How many tiles there are in a row
   */
  readonly columns: number;
}
