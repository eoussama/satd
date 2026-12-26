import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SCREEN_GROUPS } from "../../../core/consts/screen.const.ts";
import { formatScreen } from "../../../core/view/screen.helper.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ScreenMenu from "./ScreenMenu.tsx";



/**
 * @description
 * Render the screen menu and open it
 */
function open(): void {
  render(<TooltipProvider><ScreenMenu /></TooltipProvider>);
  fireEvent.click(screen.getByRole("button", { name: /^Target screen/ }));
}

describe("the screen menu", () => {
  it("should show the resolution of the target screen, and its shape in its tooltip", async () => {
    render(<TooltipProvider><ScreenMenu /></TooltipProvider>);

    expect(screen.getByRole("button", { name: /^Target screen/ }).textContent).toBe("Target screen1920 × 1080");

    fireEvent.focus(screen.getByRole("button", { name: /^Target screen/ }));
    expect(await screen.findByText("Target screen, 1920 × 1080, 16:9")).toBeDefined();
  });

  it("should follow the target screen", () => {
    render(<TooltipProvider><ScreenMenu /></TooltipProvider>);

    act(() => useViewStore.getState().setScreen({ width: 1024, height: 768 }));

    expect(screen.getByRole("button", { name: /^Target screen/ }).textContent).toBe("Target screen1024 × 768");
  });

  it("should list every screen the editor offers, under the shape it has", () => {
    open();

    expect(screen.getAllByRole("menuitemradio").map(item => item.textContent)).toEqual(SCREEN_GROUPS.flatMap(group => group.screens.map(formatScreen)));

    for (const group of SCREEN_GROUPS) {
      expect(screen.getByRole("group", { name: group.shape }).querySelectorAll("[role='menuitemradio']")).toHaveLength(group.screens.length);
    }
  });

  it("should check the screen in use, and no other", () => {
    open();

    const checked = screen.getAllByRole("menuitemradio").filter(item => item.getAttribute("aria-checked") === "true");

    expect(checked.map(item => item.textContent)).toEqual(["1920 × 1080"]);
    expect(screen.getByRole("menuitem", { name: "Custom size" }).querySelector("svg")).toBeNull();
  });

  it("should take the screen that is picked as the target screen, and fit the view to it", () => {
    act(() => useViewStore.getState().resizeStage({ x: 0, y: 0, width: 1000, height: 2000 }));
    open();

    fireEvent.click(screen.getByRole("menuitemradio", { name: "640 × 480" }));

    expect(useViewStore.getState().screen).toEqual({ width: 640, height: 480 });
    expect(useViewStore.getState().camera.zoom).toBeCloseTo((1000 - 20 - 64) / 640, 6);
    expect(screen.getByRole("button", { name: /^Target screen/ }).textContent).toBe("Target screen640 × 480");
  });

  it("should ask for a custom size in two fields that take the place of the button", () => {
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: "Custom size" }));

    expect(screen.queryByRole("button", { name: /^Target screen/ })).toBeNull();
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Screen width" }).value).toBe("1920");
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Screen height" }).value).toBe("1080");
  });

  it("should take the size that was typed as the target screen, within what a screen can be, and show the button again", () => {
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: "Custom size" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Screen width" }), { target: { value: "1000" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Screen height" }), { target: { value: "20" } });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Screen height" }), { key: "Enter" });

    expect(useViewStore.getState().screen).toEqual({ width: 1000, height: 200 });
    expect(screen.getByRole("button", { name: /^Target screen/ }).textContent).toBe("Target screen1000 × 200");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /^Target screen/ }));
  });

  it("should check the custom size in the menu while the screen is none of those offered", () => {
    act(() => useViewStore.getState().setScreen({ width: 1000, height: 700 }));
    open();

    expect(screen.getAllByRole("menuitemradio").filter(item => item.getAttribute("aria-checked") === "true")).toEqual([]);
    expect(screen.getByRole("menuitem", { name: "Custom size" }).querySelector("svg")).not.toBeNull();
  });

  it("should keep the screen it had when the custom size is given up on", () => {
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: "Custom size" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Screen width" }), { target: { value: "1000" } });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Screen width" }), { key: "Escape" });

    expect(useViewStore.getState().screen).toEqual({ width: 1920, height: 1080 });
    expect(screen.getByRole("button", { name: /^Target screen/ })).toBeDefined();
  });
});
