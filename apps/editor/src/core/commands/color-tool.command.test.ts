import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { SAMPLE_PART } from "../consts/part.const.ts";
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

  it("should have the keys that are for it wait while what reads the screen is on its way, and every other do what it does until then", async () => {
    vi.spyOn(SAMPLE_PART, "get").mockReturnValue(null);

    const heard: Array<string> = [];
    const onKey = (event: KeyboardEvent): void => void heard.push(event.key);
    const press = (key: string): void => void document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

    document.addEventListener("keydown", onKey);
    colorToolCommand.run();
    press("b");
    expect(heard).toEqual(["b"]);
    press("ArrowRight");
    press("b");
    expect(heard).toEqual(["b"]);
    await vi.waitFor(() => expect(heard).toEqual(["b", "ArrowRight", "b"]));
    document.removeEventListener("keydown", onKey);
    vi.restoreAllMocks();
    colorToolCommand.run();
  });

  it("should leave its letter to a field", () => {
    expect([colorToolCommand.shortcuts, colorToolCommand.whileTyping, colorToolCommand.repeats]).toEqual([["i"], false, false]);
  });
});
