import type { IListWindow, IVirtualList } from "../core/types/list.type.ts";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { getListWindow, getRevealScroll } from "../core/list/window.helper.ts";



/**
 * @description
 * How many rows are rendered beyond the view on each side, unless told otherwise
 */
const OVERSCAN = 8;

/**
 * @description
 * Render only the rows of a long list that are in view, so that a list of thousands is as quick as a list of ten.
 * The rows are all as tall. The element that scrolls is measured when it is laid out, when it is scrolled and when it changes size,
 * and what uses the hook renders again only when other rows come into view, not with every pixel scrolled.
 *
 * @param count - How many rows the list has
 * @param rowHeight - How tall a row is, in CSS pixels
 * @param overscan - How many rows to render beyond the view, on each side
 * @returns The ref for the element that scrolls, the rows to render, how tall they all are, and the ways to bring one into view and to go back to where it was
 */
export function useVirtualList<T extends HTMLElement>(count: number, rowHeight: number, overscan: number = OVERSCAN): IVirtualList<T> {
  const ref = useRef<T>(null);
  const [window, setWindow] = useState<IListWindow>(() => getListWindow(0, 0, rowHeight, count, overscan));
  const shownRef = useRef(window);

  /**
   * @description
   * Take the rows that are in view now, unless they are the ones already rendered: then nothing is told, and nothing renders
   */
  const measure = useCallback((): void => {
    const scroller = ref.current;

    if (scroller === null) {
      return;
    }

    const next = getListWindow(scroller.scrollTop, scroller.clientHeight, rowHeight, count, overscan);

    if (next.start !== shownRef.current.start || next.end !== shownRef.current.end) {
      shownRef.current = next;
      setWindow(next);
    }
  }, [count, rowHeight, overscan]);

  const measureRef = useRef(measure);

  useLayoutEffect(() => {
    const scroller = ref.current;

    measureRef.current = measure;

    if (scroller === null) {
      return;
    }

    const observer = new ResizeObserver(measure);

    measure();
    observer.observe(scroller);
    scroller.addEventListener("scroll", measure, { passive: true });

    return () => {
      observer.disconnect();
      scroller.removeEventListener("scroll", measure);
    };
  }, [measure]);

  // A browser tells of the scrolling only with the next frame. The row is there before that, for the key that comes next to find it.
  const reveal = useCallback((index: number): void => {
    const scroller = ref.current;

    if (scroller !== null) {
      scroller.scrollTop = getRevealScroll(scroller.scrollTop, scroller.clientHeight, rowHeight, index);
      measureRef.current();
    }
  }, [rowHeight]);

  const restore = useCallback((top: number): void => {
    if (ref.current !== null) {
      ref.current.scrollTop = top;
      measure();
    }
  }, [measure]);

  return { ref, window, height: count * rowHeight, reveal, restore };
}
