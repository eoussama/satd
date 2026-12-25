import type { JSX } from "react";

import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useNear } from "./near.hook.ts";



/**
 * @description
 * An observer that stands in for the browser's, as a test sees it
 */
interface IWatch {

  /**
   * @description
   * Tell the hook whether the element comes near
   */
  readonly tell: (near: boolean) => void;

  /**
   * @description
   * What the observer was told of where near is
   */
  readonly options: IntersectionObserverInit | undefined;

  /**
   * @description
   * What it watches
   */
  readonly watched: Array<Element>;
}

/**
 * @description
 * Have the browser tell what comes near, by the hand of the test
 *
 * @returns The observers that were made
 */
function giveObserver(): Array<IWatch> {
  const watches: Array<IWatch> = [];

  vi.stubGlobal("IntersectionObserver", class {
    readonly watched: Array<Element> = [];

    public constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      watches.push({
        tell: near => callback([{ isIntersecting: near } as IntersectionObserverEntry], this as unknown as IntersectionObserver),
        options,
        watched: this.watched,
      });
    }

    public observe(element: Element): void {
      this.watched.push(element);
    }

    public disconnect(): void {
      this.watched.length = 0;
    }
  });

  return watches;
}

/**
 * @description
 * An element in one that scrolls, which says whether it came near
 *
 * @param props - The props
 * @param props.initially - Whether it is near from the start
 * @returns The rendered elements
 */
function Row(props: { initially: boolean }): JSX.Element {
  const [ref, near] = useNear<HTMLParagraphElement>(element => element.closest("section"), "100px 0px", props.initially);

  return <section><p ref={ref}>{near ? "near" : "far"}</p></section>;
}

describe("an element that comes near the view", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be far until the browser tells it is near, and near from then on", () => {
    const watches = giveObserver();

    render(<Row initially={false} />);

    expect(screen.getByText("far")).toBeDefined();
    expect(watches[0]?.watched).toEqual([screen.getByText("far")]);
    expect(watches[0]?.options).toEqual({ root: document.querySelector("section"), rootMargin: "100px 0px" });

    act(() => watches[0]?.tell(false));

    expect(screen.getByText("far")).toBeDefined();

    act(() => watches[0]?.tell(true));

    expect(screen.getByText("near")).toBeDefined();
    expect(watches[0]?.watched).toEqual([]);
  });

  it("should be near from the start when it is known to show, and watched by nothing", () => {
    const watches = giveObserver();

    render(<Row initially />);

    expect(screen.getByText("near")).toBeDefined();
    expect(watches).toEqual([]);
  });

  it("should be near in a browser that cannot tell", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<Row initially={false} />);

    expect(screen.getByText("near")).toBeDefined();
  });
});
