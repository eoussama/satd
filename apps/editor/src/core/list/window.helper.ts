import type { IListWindow } from "../types/list.type.ts";



/**
 * @description
 * Tell which rows of a list of rows that are all as tall to render: the ones in view, and a few on either side,
 * so that a scroll shows rows that are already there
 *
 * @param scrollTop - How far the list is scrolled, in CSS pixels
 * @param viewHeight - How tall the part of the list in view is, in CSS pixels
 * @param rowHeight - How tall a row is, in CSS pixels
 * @param count - How many rows the list has
 * @param overscan - How many rows to render beyond the view, on each side
 * @returns The rows to render
 */
export function getListWindow(scrollTop: number, viewHeight: number, rowHeight: number, count: number, overscan: number): IListWindow {
  const first = Math.floor(Math.max(0, scrollTop) / rowHeight);
  const last = Math.ceil((Math.max(0, scrollTop) + Math.max(0, viewHeight)) / rowHeight);
  const start = Math.min(count, Math.max(0, first - overscan));

  return { start, end: Math.max(start, Math.min(count, last + overscan)) };
}

/**
 * @description
 * Tell how far a list has to be scrolled to bring a row into view, moving it as little as it takes:
 * to the top of the view for a row over it, to its bottom for a row under it, and not at all for a row in it.
 * A list with no height has not been laid out, and is not scrolled.
 *
 * @param scrollTop - How far the list is scrolled, in CSS pixels
 * @param viewHeight - How tall the part of the list in view is, in CSS pixels
 * @param rowHeight - How tall a row is, in CSS pixels
 * @param index - The row to bring into view, counted from 0
 * @returns How far the list is to be scrolled, in CSS pixels
 */
export function getRevealScroll(scrollTop: number, viewHeight: number, rowHeight: number, index: number): number {
  const top = index * rowHeight;
  const bottom = top + rowHeight;

  if (viewHeight <= 0) {
    return scrollTop;
  }

  if (top < scrollTop) {
    return top;
  }

  return bottom > scrollTop + viewHeight ? bottom - viewHeight : scrollTop;
}
