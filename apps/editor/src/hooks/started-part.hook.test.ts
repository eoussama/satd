import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createPart } from "../core/app/part.helper.ts";
import { useStartedPart } from "./started-part.hook.ts";



describe("useStartedPart", () => {
  it("should start as the part arrives and stop with the editor", async () => {
    const [stop, part] = [vi.fn(), createPart(async () => ({ name: "part" }))];
    const start = vi.fn(() => stop);
    const { unmount } = renderHook(() => useStartedPart(part, start));

    expect(start).not.toHaveBeenCalled();

    await part.load();

    expect(start).toHaveBeenCalledExactlyOnceWith({ name: "part" });

    unmount();

    expect(stop).toHaveBeenCalledOnce();
  });

  it("should start at once where the part is there already", async () => {
    const [stop, part] = [vi.fn(), createPart(async () => ({}))];
    const start = vi.fn(() => stop);

    await part.load();
    renderHook(() => useStartedPart(part, start)).unmount();

    expect([start.mock.calls.length, stop.mock.calls.length]).toEqual([1, 1]);
  });

  it("should not start once the editor is gone", async () => {
    const [start, part] = [vi.fn(() => () => {}), createPart(async () => ({}))];

    renderHook(() => useStartedPart(part, start)).unmount();
    await part.load();

    expect(start).not.toHaveBeenCalled();
  });
});
