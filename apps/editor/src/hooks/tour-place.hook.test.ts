import type { ITourStep } from "../core/types/tour.type.ts";

import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useTourPlace } from "./tour-place.hook.ts";



const FIRST: ITourStep = { target: "tools", side: "bottom", title: "One", text: "The first." };
const SECOND: ITourStep = { target: "search", side: "bottom", title: "Two", text: "The second." };

/**
 * @description
 * Put something on the page
 *
 * @param name - What it says of itself to the tour
 * @param read - Reads how far from the edge of the page it is
 */
function put(name: string, read: () => number): void {
  const element = document.body.appendChild(document.createElement("div"));

  element.dataset.tour = name;
  element.getBoundingClientRect = () => new DOMRect(read(), 10, 20, 20);
}

describe("useTourPlace", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  it("should have the place of the step with the first render of it, and that of the next one as it is gone to", () => {
    put("tools", () => 5);
    put("search", () => 200);

    const { result, rerender } = renderHook(({ step }) => useTourPlace(step, true), { initialProps: { step: FIRST } });

    expect(result.current?.frame.x).toBe(5);

    rerender({ step: SECOND });

    expect(result.current).toMatchObject({ pointer: SECOND, frame: { x: 200 } });
  });

  it("should follow what it points at", async () => {
    let x = 5;

    put("tools", () => x);

    const { result } = renderHook(() => useTourPlace(FIRST, true));
    const before = result.current;

    act(() => void window.dispatchEvent(new Event("resize")));
    await act(async () => new Promise<void>(resolve => void requestAnimationFrame(() => resolve())));

    // Nothing moved, and nothing renders for it.
    expect(result.current).toBe(before);

    x = 50;
    act(() => void window.dispatchEvent(new Event("resize")));
    await waitFor(() => expect(result.current?.frame.x).toBe(50));
  });

  it("should look at nothing while it does not show, and look again once it does", () => {
    let x = 5;

    put("tools", () => x);

    const { result, rerender } = renderHook(({ isShown }) => useTourPlace(FIRST, isShown), { initialProps: { isShown: false } });

    expect(result.current).toBeNull();

    x = 80;
    rerender({ isShown: true });

    expect(result.current?.frame.x).toBe(80);
  });
});
