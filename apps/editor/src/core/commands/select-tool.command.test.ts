import { describe, expect, it } from "vitest";

import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { selectToolCommand } from "./select-tool.command.ts";



describe("the select tool command", () => {
  it("should not be available while the pointer selects", () => {
    expect(selectToolCommand.isAvailable()).toBe(false);
  });

  it("should put a tool down that is taken up to draw", () => {
    useToolStore.getState().take(ETextDrawKind.BOX);

    expect(selectToolCommand.isAvailable()).toBe(true);

    selectToolCommand.run();

    expect(useToolStore.getState().tool).toBeNull();
    expect(useViewStore.getState().hand).toBe(false);
    expect(selectToolCommand.isAvailable()).toBe(false);
  });

  it("should turn the hand tool off", () => {
    useViewStore.getState().toggleHand();

    expect(selectToolCommand.isAvailable()).toBe(true);

    selectToolCommand.run();

    expect(useViewStore.getState().hand).toBe(false);
  });

  it("should leave its letter to a field", () => {
    expect(selectToolCommand.shortcuts).toEqual(["v"]);
    expect(selectToolCommand.whileTyping).toBe(false);
  });
});
