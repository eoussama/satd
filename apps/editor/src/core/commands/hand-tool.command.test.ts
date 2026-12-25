import { describe, expect, it } from "vitest";

import { useViewStore } from "../../state/view.state.ts";
import { handToolCommand } from "./hand-tool.command.ts";



describe("the hand tool command", () => {
  it("should always be available", () => {
    expect(handToolCommand.isAvailable()).toBe(true);
  });

  it("should turn the hand tool on, and off again", () => {
    expect(handToolCommand.isActive?.()).toBe(false);

    handToolCommand.run();

    expect(useViewStore.getState().hand).toBe(true);
    expect(handToolCommand.isActive?.()).toBe(true);

    handToolCommand.run();

    expect(useViewStore.getState().hand).toBe(false);
  });

  it("should leave its letter to a field, and not flicker while it is held", () => {
    expect(handToolCommand.shortcuts).toEqual(["h"]);
    expect(handToolCommand.whileTyping).toBe(false);
    expect(handToolCommand.repeats).toBe(false);
  });
});
