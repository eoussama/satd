import type { JSX } from "react";

import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createPart } from "../core/app/part.helper.ts";
import { useLoadedComponent } from "./loaded-component.hook.ts";



/**
 * @description
 * A part of the editor
 *
 * @returns Nothing to look at
 */
function Part(): JSX.Element {
  return <p />;
}

describe("a part of the editor that is loaded once it shows", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be loaded when it is to show, and be there at once from then on", async () => {
    const load = vi.fn(async () => ({ default: Part }));
    const part = createPart(load);
    const { result } = renderHook(() => useLoadedComponent(part));

    expect(result.current.component).toBeNull();

    await act(async () => {});

    expect(result.current.component).toBe(Part);
    expect(renderHook(() => useLoadedComponent(part)).result.current.component).toBe(Part);
    expect(load).toHaveBeenCalledOnce();
  });

  it("should tell why it could not be loaded, and try again when asked to", async () => {
    vi.spyOn(window, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));

    const part = createPart(vi.fn(async () => ({ default: Part })).mockRejectedValueOnce(new Error("Offline")));
    const { result } = renderHook(() => useLoadedComponent(part));

    await act(async () => {});

    expect(result.current.component).toBeNull();
    expect(result.current.error?.message).toBe("Check the connection and try again.");

    await act(async () => result.current.retry());

    expect(result.current).toMatchObject({ component: Part, error: null });
  });
});
