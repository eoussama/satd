import { ZOOM_MIN } from "@satd/viewport";
import { describe, expect, it } from "vitest";

import { useViewStore } from "../../state/view.state.ts";
import { zoomOutCommand } from "./zoom-out.command.ts";



describe("the zoom out command", () => {
  it("should step the zoom out to the previous stop", () => {
    zoomOutCommand.run();

    expect(useViewStore.getState().camera.zoom).toBe(0.75);

    zoomOutCommand.run();

    expect(useViewStore.getState().camera.zoom).toBe(0.5);
  });

  it("should not be available at the smallest zoom", () => {
    expect(zoomOutCommand.isAvailable()).toBe(true);

    useViewStore.getState().zoomTo(ZOOM_MIN);

    expect(zoomOutCommand.isAvailable()).toBe(false);
  });

  it("should run while the user types, and again and again while its shortcut is held", () => {
    expect(zoomOutCommand.whileTyping).toBe(true);
    expect(zoomOutCommand.repeats).toBe(true);
  });
});
