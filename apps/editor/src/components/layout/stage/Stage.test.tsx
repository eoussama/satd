import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TYPING_HELP_ID } from "../../../core/consts/typing.const.ts";
import { RULER_SIZE } from "../../../core/consts/view.const.ts";
import { EViewOption } from "../../../core/enums/view-option.enum.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import Stage from "./Stage.tsx";



/**
 * @description
 * Find the canvas of the stage
 *
 * @returns The element the keys and the pointer are heard on
 */
function canvas(): HTMLElement {
  return screen.getByRole("application", { name: "Canvas" });
}

describe("the stage", () => {
  it("should be the main part of the editor", () => {
    render(<TooltipProvider><Stage /></TooltipProvider>);

    expect(screen.getByRole("main").contains(canvas())).toBe(true);
  });

  it("should hold the game's screen on a canvas, under the canvas of the game view and the canvas of the overlay", () => {
    render(<TooltipProvider><Stage /></TooltipProvider>);

    const game = screen.getByRole("img", { name: "Game screen" });

    expect(game.tagName).toBe("CANVAS");
    expect(canvas().firstElementChild).toBe(game);
    expect(Array.from(canvas().querySelectorAll("canvas"), canvas => canvas.dataset.layer)).toEqual(["content", "game", "client", "overlay"]);
  });

  it("should have beside it what a screen reader is told of a text that is typed on it, hidden until it is asked for", () => {
    render(<TooltipProvider><Stage /></TooltipProvider>);

    const help = document.getElementById(TYPING_HELP_ID);

    expect(help?.textContent).toBe("Enter for a new line, Escape when you are done");
    expect(help?.hidden).toBe(true);
    expect(canvas().contains(help)).toBe(false);
  });

  it("should say once, beside the canvases and not on them, that it shows the document in outline", () => {
    render(<TooltipProvider><Stage /></TooltipProvider>);

    const notice = screen.getByRole("note", { name: "Outline view" });

    expect(canvas().contains(notice)).toBe(false);
    expect(screen.getByRole("main").contains(notice)).toBe(true);
  });

  it("should have what it says in the middle of what the rulers leave of it, and never over one", () => {
    render(<TooltipProvider><Stage /></TooltipProvider>);

    const place = screen.getByRole("note").parentElement;

    expect(place?.style.left).toBe(`${RULER_SIZE}px`);

    act(() => useViewStore.getState().toggleOption(EViewOption.RULERS));

    expect(place?.style.left).toBe("0px");
  });

  it("should keep what it shows within itself, and every gesture of a finger for itself", () => {
    render(<TooltipProvider><Stage /></TooltipProvider>);

    expect(canvas().className).toContain("overflow-hidden");
    expect(canvas().className).toContain("touch-none");
  });

  it("should have the color its canvases give what surrounds the game's screen, before they have drawn anything", () => {
    render(<TooltipProvider><Stage /></TooltipProvider>);

    expect(canvas().className).toContain("bg-surround");
  });

  it("should be reached by the Tab key, under a name, and leave its keys to it", () => {
    render(<TooltipProvider><Stage /></TooltipProvider>);

    expect(canvas().tabIndex).toBe(0);
  });

  it("should open its menu on a right click, and forget where once it is closed", async () => {
    render(<TooltipProvider><Stage /></TooltipProvider>);
    fireEvent.pointerDown(canvas(), { clientX: 40, clientY: 50, button: 2 });
    fireEvent.contextMenu(canvas(), { clientX: 40, clientY: 50, button: 2 });

    expect(screen.getByRole("menuitem", { name: /^Paste/ })).toBeDefined();
    expect(useToolStore.getState().menu).toEqual({ x: 40, y: 50 });

    fireEvent.keyDown(screen.getByRole("menu", { name: "Canvas" }), { key: "Escape" });

    expect(useToolStore.getState().menu).toBeNull();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("should be panned by the wheel", () => {
    render(<TooltipProvider><Stage /></TooltipProvider>);

    canvas().dispatchEvent(new WheelEvent("wheel", { deltaY: 60, bubbles: true, cancelable: true }));

    expect(useViewStore.getState().camera.y).toBe(60);
  });

  it("should not render again when the view changes, which is drawn without it", () => {
    render(<TooltipProvider><Stage /></TooltipProvider>);

    const stage = canvas();
    const game = screen.getByRole("img", { name: "Game screen" });

    useViewStore.getState().panBy({ x: 30, y: 30 });
    useViewStore.getState().zoomIn();

    expect(canvas()).toBe(stage);
    expect(screen.getByRole("img", { name: "Game screen" })).toBe(game);
  });
});
