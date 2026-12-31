import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { EWheelAction } from "../../../core/enums/wheel-action.enum.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import SetupEditor from "./SetupEditor.tsx";



describe("how the editor looks and works, in the setup", () => {
  afterEach(() => void Reflect.deleteProperty(navigator, "platform"));

  it("should have what the wheel does pressed, and set the other, which stays at another click", () => {
    render(<SetupEditor />);

    const wheel = within(screen.getByRole("group", { name: "Mouse wheel" }));

    expect(wheel.getAllByRole("button").map(button => [button.textContent, button.getAttribute("aria-pressed")])).toEqual([["Pans", "true"], ["Zooms", "false"]]);

    fireEvent.click(wheel.getByRole("button", { name: "Zooms" }));
    fireEvent.click(wheel.getByRole("button", { name: "Zooms" }));

    expect(useSettingsStore.getState().settings.canvas.wheel).toBe(EWheelAction.ZOOM);
    expect(wheel.getByRole("button", { name: "Zooms" }).getAttribute("aria-pressed")).toBe("true");
  });

  it.each([["MacIntel", "⌘"], ["Win32", "Ctrl"]])("should name the key of the system the page is on, as on %s", (platform, key) => {
    Object.defineProperty(navigator, "platform", { value: platform, configurable: true });
    render(<SetupEditor />);

    expect(screen.getByRole("group", { name: "Mouse wheel", description: `What it does by itself. With ${key} held it always zooms.` })).toBeDefined();
  });

  it("should switch the options of the view, filled in as they are", () => {
    render(<SetupEditor />);

    const canvas = within(screen.getByRole("group", { name: "On the canvas", description: "To place things by." }));

    expect(canvas.getAllByRole("switch").map(item => [item.getAttribute("aria-label"), item.getAttribute("aria-checked")])).toEqual([["Rulers", "true"], ["Grid", "false"], ["Snapping", "true"]]);

    canvas.getAllByRole("switch").forEach(item => fireEvent.click(item));

    expect(useViewStore.getState().options).toMatchObject({ rulers: false, grid: true, snapping: false });
  });
});
