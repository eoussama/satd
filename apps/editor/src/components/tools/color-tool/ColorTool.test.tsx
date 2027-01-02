import type { ITestStage } from "../../../test/pointer.ts";
import { act, render, waitFor } from "@testing-library/react";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SAMPLE_PART } from "../../../core/consts/part.const.ts";
import { EStageTool } from "../../../core/enums/stage-tool.enum.ts";
import { toggleColorTool } from "../../../core/sample/tool.helper.ts";
import { useAnnounceStore } from "../../../state/announce.state.ts";
import { useCursorStore } from "../../../state/cursor.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSampleStore } from "../../../state/sample.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { addSprite, key, mountStage } from "../../../test/pointer.ts";
import ColorTool from "./ColorTool.tsx";



let stage: ITestStage;

/**
 * @description
 * Read what the magnifier says
 *
 * @returns The color and what it is of, or null while it does not show
 */
function readLens(): string | null {
  const lens = document.querySelector<HTMLElement>("[data-slot=color-lens]");

  return lens === null || lens.style.visibility !== "visible" ? null : lens.textContent;
}

/**
 * @description
 * Read the tint of the sprite that is selected
 *
 * @returns The color
 */
function readTint(): number | undefined {
  return useDocumentStore.getState().history.present.state.textdraws.find(({ id }) => id === "to")?.color;
}

describe("the magnifier of the color picker", () => {
  beforeEach(async () => {
    stage = mountStage();
    stage.container.dataset.slot = "canvas";
    stage.container.tabIndex = 0;
    addSprite("from", 100, 100);
    addSprite("to", 300, 100);
    useDocumentStore.getState().change("Tint", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "from" ? { ...textdraw, color: 0xF2C14E80 } : textdraw) }));
    useDocumentStore.getState().select(["to"]);
    await SAMPLE_PART.load();
    render(<ColorTool />);
  });

  afterEach(() => {
    stage.dispose();
  });

  it("should be there while the tool is taken up and the pointer is on the canvas, and say what is there", async () => {
    expect(document.querySelector("[data-slot=color-lens]")).toBeNull();

    act(() => toggleColorTool());
    expect(document.querySelector("[data-slot=color-lens]")).not.toBeNull();
    expect(readLens()).toBeNull();

    stage.pointer("pointermove", 150, 150);
    await waitFor(() => expect(readLens()).toBe("0xF2C14E80Picture of from"));

    stage.pointer("pointermove", 700, 700);
    await waitFor(() => expect(readLens()).toBe("No colorNothing here"));
  });

  it("should take the color with a click, and stay taken up where there is none", () => {
    act(() => toggleColorTool());
    act(() => stage.click(700, 700));
    expect(useToolStore.getState().tool).toBe(EStageTool.COLOR);

    act(() => stage.click(150, 150));
    expect(readTint()).toBe(0xF2C14E80);
    expect(useToolStore.getState().tool).toBeNull();
    expect(document.querySelector("[data-slot=color-lens]")).toBeNull();
  });

  it("should take the color of a click that comes before what reads the screen is there, and none once the tool was put down by then", async () => {
    const get = vi.spyOn(SAMPLE_PART, "get").mockReturnValue(null);
    const before = readTint();

    act(() => toggleColorTool());
    act(() => stage.click(110, 110));
    act(() => toggleColorTool());
    await act(async () => SAMPLE_PART.load());
    expect(readTint()).toBe(before);

    act(() => toggleColorTool());
    act(() => stage.click(110, 110));
    expect(readTint()).toBe(before);
    await waitFor(() => expect(readTint()).toBe(0xF2C14E80));
    expect(useToolStore.getState().tool).toBeNull();
    get.mockRestore();
  });

  it("should point where a finger is, take the color where it is lifted, and give up on a second one", () => {
    const touch = { pointerType: "touch" };

    act(() => toggleColorTool());
    stage.pointer("pointerdown", 500, 300, touch);
    stage.pointer("pointermove", 400, 200, touch);
    expect(useSampleStore.getState().finger).toEqual({ x: 400, y: 200 });

    stage.pointer("pointerdown", 600, 300, { ...touch, pointerId: 2 });
    expect(useSampleStore.getState().finger).toBeNull();
    stage.pointer("pointerup", 600, 300, { ...touch, pointerId: 2 });
    stage.pointer("pointerup", 400, 200, touch);
    expect(readTint()).not.toBe(0xF2C14E80);

    stage.pointer("pointerdown", 500, 300, touch);
    stage.pointer("pointermove", 150, 150, touch);
    act(() => stage.pointer("pointerup", 150, 150, touch));
    expect(readTint()).toBe(0xF2C14E80);
  });

  it("should go by a pixel with the arrow keys and ten with Shift from where the pointer is, move nothing with them, and take the color with Enter", () => {
    act(() => toggleColorTool());

    const press = (name: string, init: KeyboardEventInit = {}): unknown => {
      act(() => void key("keydown", name, init));

      return useCursorStore.getState().position;
    };
    const { history } = useDocumentStore.getState();

    stage.pointer("pointermove", 190, 150);
    expect(press("ArrowRight")).toEqual({ x: 191.5, y: 150.5 });
    expect(press("ArrowDown", { shiftKey: true })).toEqual({ x: 191.5, y: 160.5 });
    expect(useDocumentStore.getState().history).toBe(history);

    // One that is held since the command menu was left with it is not pressed for the tool.
    press("Enter", { repeat: true });
    expect(useDocumentStore.getState().history).toBe(history);

    press("Enter");
    expect(readTint()).toBe(0xF2C14E80);
    // No pointer is where the keys went.
    expect(useCursorStore.getState().position).toBeNull();
  });

  it("should start in the middle of the view with the keys where no pointer is there, and have the canvas follow them", () => {
    act(() => toggleColorTool());
    act(() => void key("keydown", "Enter"));
    expect(useCursorStore.getState().position).toEqual({ x: 500.5, y: 400.5 });
    expect(useToolStore.getState().tool).toBe(EStageTool.COLOR);

    useViewStore.setState({ camera: { x: 480, y: 300, zoom: 1 } });
    useCursorStore.getState().move({ x: 30, y: 30 });
    act(() => void key("keydown", "ArrowLeft", { shiftKey: true }));
    expect(useViewStore.getState().camera.x).toBeLessThan(480);
  });

  it("should tell a screen reader the color and what it is of, once the pointer rests", async () => {
    act(() => toggleColorTool());
    stage.pointer("pointermove", 150, 150);

    await waitFor(() => expect(useAnnounceStore.getState().said.at(-1)?.message).toBe("0xF2C14E80, picture of from"));
  });
});
