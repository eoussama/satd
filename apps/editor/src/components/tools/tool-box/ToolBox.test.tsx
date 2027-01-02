import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EStageTool } from "../../../core/enums/stage-tool.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ToolBox from "./ToolBox.tsx";



/**
 * @description
 * Render the toolbox beside a canvas
 */
function mount(): void {
  render(
    <TooltipProvider>
      <ToolBox />
      <div data-slot="canvas" tabIndex={0} />
    </TooltipProvider>,
  );
}

/**
 * @description
 * List which tools are taken up
 *
 * @returns What they are called
 */
function listOn(): Array<string | null> {
  return [...document.querySelectorAll("[data-tool][aria-pressed=true]")].map(button => button.getAttribute("aria-label"));
}

describe("the toolbox", () => {
  it("should have what selects, the hand, what draws nothing and a tool for each kind, each with the icon of its kind", () => {
    mount();

    expect([...document.querySelectorAll("[data-tool]")].map(button => button.getAttribute("aria-label"))).toEqual(["Select", "Hand", "Zoom", "Color picker", "Text", "Box", "Sprite", "Model", "Prefab", "Help"]);
    expect([...document.querySelectorAll("[data-tool] [data-kind]")].map(icon => icon.getAttribute("data-kind"))).toEqual(["text", "box", "sprite", "preview", "prefab"]);
  });

  it("should show the one that is taken up, which is what selects while no other is", () => {
    mount();
    expect(listOn()).toEqual(["Select"]);

    fireEvent.click(screen.getByRole("button", { name: "Box" }));
    expect(useToolStore.getState().tool).toBe(ETextDrawKind.BOX);
    expect(listOn()).toEqual(["Box"]);
    expect(document.activeElement).toBe(document.querySelector("[data-slot=canvas]"));

    fireEvent.click(screen.getByRole("button", { name: "Hand" }));
    expect([useToolStore.getState().tool, useViewStore.getState().hand]).toEqual([null, true]);
    expect(listOn()).toEqual(["Hand"]);

    fireEvent.click(screen.getByRole("button", { name: "Zoom" }));
    expect([useToolStore.getState().tool, useViewStore.getState().hand]).toEqual([EStageTool.ZOOM, false]);
    expect(listOn()).toEqual(["Zoom"]);

    fireEvent.click(screen.getByRole("button", { name: "Zoom" }));
    expect(listOn()).toEqual(["Select"]);

    fireEvent.click(screen.getByRole("button", { name: "Text" }));
    expect(useViewStore.getState().hand).toBe(false);
    expect(listOn()).toEqual(["Text"]);

    fireEvent.click(screen.getByRole("button", { name: "Select" }));
    expect(listOn()).toEqual(["Select"]);
  });

  it("should open what a sprite and a model are picked in beside it, and close it with the tool as that is pressed again", async () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Sprite" }));

    expect(useToolStore.getState()).toMatchObject({ tool: ETextDrawKind.SPRITE, picker: ETextDrawKind.SPRITE });
    expect(await screen.findByRole("dialog", { name: "Pick a sprite" })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Model" }));
    expect(await screen.findByRole("dialog", { name: "Pick a model" })).toBeDefined();
    expect(listOn()).toEqual(["Model"]);

    fireEvent.click(screen.getByRole("button", { name: "Model" }));
    expect(listOn()).toEqual(["Select"]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("should be one stop of the Tab key, at the tool that is taken up, and be gone through with the arrow keys", () => {
    mount();
    act(() => useToolStore.getState().take(ETextDrawKind.BOX));

    expect([...document.querySelectorAll("[data-tool][tabindex='0']")].map(button => button.getAttribute("aria-label"))).toEqual(["Box"]);

    const focused: Array<string | null | undefined> = [];

    act(() => screen.getByRole("button", { name: "Box" }).focus());

    for (const key of ["ArrowDown", "End", "ArrowDown", "ArrowUp", "Home"]) {
      fireEvent.keyDown(document.activeElement!, { key });
      focused.push(document.activeElement?.getAttribute("aria-label"));
    }

    expect(focused).toEqual(["Sprite", "Help", "Select", "Help", "Select"]);
  });

  it("should say what each is, how it is used and with which shortcut", async () => {
    mount();
    fireEvent.focus(screen.getByRole("button", { name: "Hand" }));
    expect((await screen.findByText("Hand")).textContent).toBe("HandH");

    fireEvent.focus(screen.getByRole("button", { name: "Zoom" }));
    expect((await screen.findByText("Zoom")).textContent).toBe("ZoomZ");

    fireEvent.focus(screen.getByRole("button", { name: "Text" }));
    expect((await screen.findByText("Text, click or drag it onto the screen")).textContent).toBe("Text, click or drag it onto the screenT");
  });
});
