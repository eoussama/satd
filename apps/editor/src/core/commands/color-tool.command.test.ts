import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { colorToolCommand } from "./color-tool.command.ts";



describe("the color picker command", () => {
  beforeEach(() => {
    const canvas = document.body.appendChild(document.createElement("div"));

    canvas.dataset.slot = "canvas";
    canvas.tabIndex = 0;
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should take the tool up in place of the hand, give the keys to the canvas, and put it down again", () => {
    useViewStore.getState().toggleHand();
    colorToolCommand.run();

    expect([useToolStore.getState().tool, useViewStore.getState().hand]).toEqual([EStageTool.COLOR, false]);
    expect(document.activeElement?.getAttribute("data-slot")).toBe("canvas");

    colorToolCommand.run();

    expect(useToolStore.getState().tool).toBeNull();
  });

  it("should leave its letter to a field", () => {
    expect([colorToolCommand.shortcuts, colorToolCommand.whileTyping, colorToolCommand.repeats]).toEqual([["i"], false, false]);
  });
});
