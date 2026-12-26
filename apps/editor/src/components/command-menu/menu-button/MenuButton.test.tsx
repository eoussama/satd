import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDialogStore } from "../../../state/dialog.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import MenuButton from "./MenuButton.tsx";



describe("the button of the command menu", () => {
  it("should say what it opens and with which shortcut, and open it", () => {
    render(<TooltipProvider><MenuButton /></TooltipProvider>);

    const button = screen.getByRole("button", { name: "Search or do anything" });

    expect(button.textContent).toBe("Search or do anythingCtrl+K");

    fireEvent.click(button);

    expect(useDialogStore.getState().menu).toBe(true);
  });
});
