import { EHandle } from "@satd/snap";
import { describe, expect, it, vi } from "vitest";

import { EDragKind } from "../core/enums/drag-kind.enum.ts";
import { ETextDrawKind } from "../core/enums/textdraw-kind.enum.ts";
import { useToolStore } from "./tool.state.ts";



describe("the tool store", () => {
  it("should start with the pointer over nothing, no drag and no tool that draws", () => {
    const { cursor, handle, drag, tool } = useToolStore.getState();

    expect([cursor, handle, drag, tool]).toEqual(["", null, null, null]);
  });

  it("should take a tool up that draws, and put it down, and tell no listener of the one that is taken up already", () => {
    const listener = vi.fn();
    const unsubscribe = useToolStore.subscribe(listener);

    useToolStore.getState().take(ETextDrawKind.BOX);
    useToolStore.getState().take(ETextDrawKind.BOX);

    expect(useToolStore.getState().tool).toBe(ETextDrawKind.BOX);
    expect(listener).toHaveBeenCalledOnce();

    useToolStore.getState().take(null);
    unsubscribe();

    expect(useToolStore.getState().tool).toBeNull();
  });

  it("should take what a press would do, and tell no listener when it is what it was", () => {
    const listener = vi.fn();
    const unsubscribe = useToolStore.subscribe(listener);

    useToolStore.getState().point("ew-resize", EHandle.RIGHT);
    useToolStore.getState().point("ew-resize", EHandle.RIGHT);
    unsubscribe();

    expect(useToolStore.getState().handle).toBe(EHandle.RIGHT);
    expect(useToolStore.getState().cursor).toBe("ew-resize");
    expect(listener).toHaveBeenCalledOnce();
  });

  it("should take what a drag shows, and that it is over", () => {
    const drag = { kind: EDragKind.MOVE, marquee: null, guides: null, readout: "" };

    useToolStore.getState().show(drag);

    expect(useToolStore.getState().drag).toBe(drag);

    useToolStore.getState().show(null);

    expect(useToolStore.getState().drag).toBeNull();
  });

  it("should take what a click reached under another TextDraw, and that the next one reached none", () => {
    useToolStore.getState().reach("a");

    expect(useToolStore.getState().reached).toBe("a");

    useToolStore.getState().reach(null);

    expect(useToolStore.getState().reached).toBeNull();
  });

  it("should take where the menu of the canvas was opened, and that it is closed", () => {
    useToolStore.getState().openMenu({ x: 10, y: 20 });

    expect(useToolStore.getState().menu).toEqual({ x: 10, y: 20 });

    useToolStore.getState().openMenu(null);

    expect(useToolStore.getState().menu).toBeNull();
  });

  it("should take whether the menu of the canvas was opened with nothing selected", () => {
    useToolStore.getState().setMenuOnNothing(false);

    expect(useToolStore.getState().menuOnNothing).toBe(false);

    useToolStore.getState().setMenuOnNothing(true);

    expect(useToolStore.getState().menuOnNothing).toBe(true);
  });
});
