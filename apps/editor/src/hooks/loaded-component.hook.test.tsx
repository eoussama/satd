import type { JSX } from "react";

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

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
  it("should be loaded when it is wanted, and be there at once from then on", async () => {
    const load = vi.fn(async () => ({ default: Part }));
    const { rerender, result } = renderHook(({ wanted }) => useLoadedComponent(load, wanted), { initialProps: { wanted: false } });

    expect(load).not.toHaveBeenCalled();

    await act(async () => rerender({ wanted: true }));

    expect(result.current.component).toBe(Part);
    expect(renderHook(() => useLoadedComponent(load)).result.current.component).toBe(Part);
    expect(load).toHaveBeenCalledOnce();
  });

  it("should tell that it could not be loaded, and try again when asked to", async () => {
    const load = vi.fn(async () => ({ default: Part })).mockRejectedValueOnce(new Error("Offline"));
    const { result } = renderHook(() => useLoadedComponent(load));

    await act(async () => {});

    expect(result.current).toMatchObject({ component: null, failed: true });

    await act(async () => result.current.retry());

    expect(result.current).toMatchObject({ component: Part, failed: false });
  });
});
