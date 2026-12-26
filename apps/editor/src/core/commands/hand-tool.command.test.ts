import { describe, expect, it } from "vitest";

import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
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

  it("should put a tool down that is taken up to draw", () => {
    useToolStore.getState().take(ETextDrawKind.TEXT);
    handToolCommand.run();

    expect(useToolStore.getState().tool).toBeNull();
    expect(useViewStore.getState().hand).toBe(true);
  });

  it("should leave its letter to a field, and not flicker while it is held", () => {
    expect(handToolCommand.shortcuts).toEqual(["h"]);
    expect(handToolCommand.whileTyping).toBe(false);
    expect(handToolCommand.repeats).toBe(false);
  });
});
