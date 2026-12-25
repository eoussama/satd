import { ZOOM_MAX } from "@satd/viewport";
import { describe, expect, it } from "vitest";

import { useViewStore } from "../../state/view.state.ts";
import { zoomInCommand } from "./zoom-in.command.ts";



describe("the zoom in command", () => {
  it("should step the zoom in to the next stop", () => {
    zoomInCommand.run();

    expect(useViewStore.getState().camera.zoom).toBe(1.5);

    zoomInCommand.run();

    expect(useViewStore.getState().camera.zoom).toBe(2);
  });

  it("should not be available at the largest zoom", () => {
    expect(zoomInCommand.isAvailable()).toBe(true);

    useViewStore.getState().zoomTo(ZOOM_MAX);

    expect(zoomInCommand.isAvailable()).toBe(false);
  });

  it("should run while the user types, and again and again while its shortcut is held", () => {
    expect(zoomInCommand.whileTyping).toBe(true);
    expect(zoomInCommand.repeats).toBe(true);
  });

  it("should be run by the key that types a plus, and by the one that types an equals sign beside it", () => {
    expect(zoomInCommand.shortcuts).toEqual(["mod+plus", "mod+="]);
  });
});
