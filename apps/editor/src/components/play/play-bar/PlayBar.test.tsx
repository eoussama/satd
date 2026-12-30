import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useDialogStore } from "../../../state/dialog.state.ts";
import { usePlayStore } from "../../../state/play.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PlayBar from "./PlayBar.tsx";



describe("the bar of the preview", () => {
  beforeEach(() => void render(<TooltipProvider><PlayBar /></TooltipProvider>));

  it("should say which screen it is", () => {
    expect(document.querySelector("[data-slot=play-bar]")?.textContent).toContain("Preview1920 × 1080");
  });

  it("should switch the HUD and the chat, each without the other, where they are switched for the canvas", () => {
    const [hud, chat] = ["HUD", "Chat"].map(name => screen.getByRole("switch", { name }));
    const read = (): Readonly<Record<string, boolean>> => useSettingsStore.getState().settings.hud.parts;

    expect([hud, chat].map(part => part?.getAttribute("aria-checked"))).toEqual(["false", "false"]);

    fireEvent.click(chat!);

    expect(read()).toMatchObject({ chat: true, map: false, health: false });

    fireEvent.click(hud!);

    expect([hud, chat].map(part => part?.getAttribute("aria-checked"))).toEqual(["true", "true"]);
    expect(read()).toMatchObject({ chat: true, map: true, health: true });

    fireEvent.click(chat!);

    expect(read()).toMatchObject({ chat: false, map: true });
  });

  it("should switch the selecting off, and the rectangles on", () => {
    fireEvent.click(screen.getByRole("switch", { name: "Selecting" }));
    fireEvent.click(screen.getByRole("switch", { name: "Click areas" }));

    expect(usePlayStore.getState()).toMatchObject({ isSelecting: false, showsAreas: true });
  });

  it("should set the hover color of the project, as it is typed or picked", () => {
    const field = screen.getByRole("textbox", { name: "Hover color" });

    expect(field.getAttribute("value")).toBe("0xFFD166FF");

    fireEvent.change(field, { target: { value: "0xFF000080" } });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(useViewStore.getState().hoverColor).toBe(0xFF000080);
  });

  it("should lead back to the editor", () => {
    useDialogStore.getState().openPreview();
    fireEvent.click(screen.getByRole("button", { name: "Back to editing" }));

    expect(useDialogStore.getState().preview).toBe(false);
  });
});
