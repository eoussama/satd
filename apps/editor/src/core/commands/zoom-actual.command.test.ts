import { describe, expect, it } from "vitest";

import { useViewStore } from "../../state/view.state.ts";
import { zoomActualCommand } from "./zoom-actual.command.ts";



describe("the zoom to 100% command", () => {
  it("should set the zoom to 100%", () => {
    useViewStore.getState().zoomTo(3);

    zoomActualCommand.run();

    expect(useViewStore.getState().camera.zoom).toBe(1);
  });

  it("should not be available at 100%", () => {
    expect(zoomActualCommand.isAvailable()).toBe(false);

    useViewStore.getState().zoomTo(0.5);

    expect(zoomActualCommand.isAvailable()).toBe(true);
  });

  it("should keep the middle of the view where it is", () => {
    useViewStore.getState().resizeStage({ x: 0, y: 0, width: 800, height: 600 });

    const { camera } = useViewStore.getState();
    const middle = { x: camera.x + 410 / camera.zoom, y: camera.y + 310 / camera.zoom };

    zoomActualCommand.run();

    expect(useViewStore.getState().camera.x + 410).toBeCloseTo(middle.x, 6);
    expect(useViewStore.getState().camera.y + 310).toBeCloseTo(middle.y, 6);
  });

  it("should run while the user types", () => {
    expect(zoomActualCommand.whileTyping).toBe(true);
  });
});
