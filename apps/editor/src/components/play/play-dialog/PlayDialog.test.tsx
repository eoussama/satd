import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDialogStore } from "../../../state/dialog.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PlayDialog from "./PlayDialog.tsx";



describe("the preview", () => {
  it("should show nothing until it is opened, then the screen with the focus on it, in the dark look", async () => {
    render(<TooltipProvider><PlayDialog /></TooltipProvider>);

    expect(screen.queryByRole("dialog")).toBeNull();

    act(() => useDialogStore.getState().openPreview());

    const dialog = await screen.findByRole("dialog", { name: "Preview" });
    const board = await screen.findByRole("group", { name: "The game's screen" });

    expect(dialog.dataset.ground).toBe("dark");
    await waitFor(() => expect(document.activeElement).toBe(board));
  });

  it("should close with the Escape key", async () => {
    render(<TooltipProvider><PlayDialog /></TooltipProvider>);
    act(() => useDialogStore.getState().openPreview());

    const board = await screen.findByRole("group", { name: "The game's screen" });

    act(() => void board.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));

    expect(useDialogStore.getState().preview).toBe(false);
  });
});
