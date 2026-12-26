import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SheetButton from "./SheetButton.tsx";



describe("the button of the code", () => {
  it("should be called what it says, open the panel and close it, and show which it is", () => {
    render(<TooltipProvider><SheetButton /></TooltipProvider>);

    const button = screen.getByRole("button", { name: "Code" });

    expect(button.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(button);

    expect(useSettingsStore.getState().settings.panels.sheet.collapsed).toBe(false);
    expect(button.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(button);

    expect(useSettingsStore.getState().settings.panels.sheet.collapsed).toBe(true);
  });

  it("should say in its tooltip what it shows and with which shortcut, for where it is an icon alone", async () => {
    render(<TooltipProvider><SheetButton /></TooltipProvider>);
    fireEvent.focus(screen.getByRole("button", { name: "Code" }));

    expect((await screen.findByText("Text and Pawn code")).textContent).toBe("Text and Pawn codeCtrl+J");
  });
});
