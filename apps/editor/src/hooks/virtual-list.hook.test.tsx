import type { JSX } from "react";

import type { IVirtualList } from "../core/types/list.type.ts";

import { act, fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useVirtualList } from "./virtual-list.hook.ts";



let list: IVirtualList<HTMLDivElement>;
let renders = 0;

/**
 * @description
 * A list that renders only the rows in view, 280 pixels tall, with rows of 28
 *
 * @param props - The props of the list
 * @param props.count - How many rows it has
 * @returns The rendered list
 */
function List(props: { count: number }): JSX.Element {
  list = useVirtualList<HTMLDivElement>(props.count, 28, 2);
  renders++;

  return (
    <div
      data-testid="scroller"
      ref={(element) => {
        if (element !== null) {
          Object.defineProperty(element, "clientHeight", { configurable: true, value: 280 });
        }

        list.ref.current = element;
      }}
    />
  );
}

/**
 * @description
 * Scroll the list
 *
 * @param scroller - The element that scrolls
 * @param top - How far to scroll it, in CSS pixels
 */
function scroll(scroller: HTMLElement, top: number): void {
  scroller.scrollTop = top;
  fireEvent.scroll(scroller);
}

describe("useVirtualList", () => {
  it("should render the rows in view and a few beyond, however many the list has", () => {
    render(<List count={2304} />);

    expect(list.window).toEqual({ start: 0, end: 12 });
  });

  it("should say how tall all the rows are together", () => {
    render(<List count={2304} />);

    expect(list.height).toBe(2304 * 28);
  });

  it("should render other rows as the list is scrolled", () => {
    const { getByTestId } = render(<List count={2304} />);

    scroll(getByTestId("scroller"), 2800);

    expect(list.window).toEqual({ start: 98, end: 112 });
  });

  it("should not render again for a scroll that brings no other row into view", () => {
    const { getByTestId } = render(<List count={2304} />);

    scroll(getByTestId("scroller"), 285);

    const before = renders;

    scroll(getByTestId("scroller"), 290);
    scroll(getByTestId("scroller"), 300);

    expect(renders).toBe(before);
  });

  it("should follow the number of rows", () => {
    const { rerender } = render(<List count={2304} />);

    rerender(<List count={5} />);

    expect(list.window).toEqual({ start: 0, end: 5 });
    expect(list.height).toBe(140);
  });

  it("should scroll just as far as it takes to bring a row into view", () => {
    const { getByTestId } = render(<List count={2304} />);
    const scroller = getByTestId("scroller");

    act(() => list.reveal(4));

    expect(scroller.scrollTop).toBe(0);

    act(() => list.reveal(20));

    expect(scroller.scrollTop).toBe(21 * 28 - 280);

    act(() => list.reveal(2));

    expect(scroller.scrollTop).toBe(56);
  });

  it("should have a row there as it is brought into view, and not once the browser tells of the scrolling", () => {
    render(<List count={2304} />);
    act(() => list.reveal(1000));

    expect(list.window).toEqual({ start: 989, end: 1003 });
  });
});
