import type { ReactNode } from "react";

import type { IVirtualGrid } from "../core/types/list.type.ts";

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useVirtualGrid } from "./virtual-grid.hook.ts";



let grid: IVirtualGrid<HTMLDivElement>;

/**
 * @description
 * A grid that scrolls, 300 pixels tall, with tiles 90 pixels wide at least in rows of 100
 *
 * @param width - How wide it is, in CSS pixels
 * @param count - How many tiles it has
 * @returns The component
 */
function createGrid(width: number, count: number): () => ReactNode {
  return function Grid() {
    grid = useVirtualGrid<HTMLDivElement>(count, 90, 100);

    return (
      <div
        ref={(element) => {
          if (element !== null) {
            Object.defineProperties(element, { clientWidth: { configurable: true, value: width }, clientHeight: { configurable: true, value: 300 } });
          }

          grid.ref.current = element;
        }}
      />
    );
  };
}

describe("useVirtualGrid", () => {
  it("should have as many tiles in a row as fit, and be as tall as all the rows", () => {
    const Grid = createGrid(550, 1000);

    render(<Grid />);

    expect(grid.columns).toBe(6);
    expect(grid.height).toBe(Math.ceil(1000 / 6) * 100);
  });

  it("should render the rows in view and a few beyond, however many tiles it has", () => {
    const Grid = createGrid(550, 14_000);

    render(<Grid />);

    expect(grid.window).toEqual({ start: 0, end: 5 });
  });

  it("should have one tile in a row where not even one fits", () => {
    const Grid = createGrid(40, 3);

    render(<Grid />);

    expect(grid.columns).toBe(1);
    expect(grid.window.end).toBe(3);
  });
});
