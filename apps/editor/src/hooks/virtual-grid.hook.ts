import type { IVirtualGrid } from "../core/types/list.type.ts";

import { useLayoutEffect, useState } from "react";
import { useVirtualList } from "./virtual-list.hook.ts";



/**
 * @description
 * How many rows of tiles are rendered beyond the view on each side
 */
const OVERSCAN = 2;

/**
 * @description
 * Render only the tiles of a long grid that are in view, so that a grid of thousands is as quick as one of ten.
 * There are as many tiles in a row as fit the width of what scrolls, and every row is as tall.
 *
 * @param count - How many tiles the grid has
 * @param tileWidth - How wide a tile is at least, in CSS pixels
 * @param rowHeight - How tall a row is, in CSS pixels
 * @returns The ref for the element that scrolls, how many tiles are in a row, the rows to render, how tall they all are,
 * and the way to bring one into view
 */
export function useVirtualGrid<T extends HTMLElement>(count: number, tileWidth: number, rowHeight: number): IVirtualGrid<T> {
  const [columns, setColumns] = useState(1);
  const list = useVirtualList<T>(Math.ceil(count / columns), rowHeight, OVERSCAN);
  const { ref } = list;

  useLayoutEffect(() => {
    const scroller = ref.current;

    if (scroller === null) {
      return;
    }

    /**
     * @description
     * Take how many tiles fit in a row now
     */
    const measure = (): void => {
      setColumns(Math.max(1, Math.floor(scroller.clientWidth / tileWidth)));
    };

    const observer = new ResizeObserver(measure);

    measure();
    observer.observe(scroller);

    return () => observer.disconnect();
  }, [ref, tileWidth]);

  return { ...list, columns };
}
