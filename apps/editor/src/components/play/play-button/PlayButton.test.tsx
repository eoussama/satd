import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PlayButton from "./PlayButton.tsx";



describe("the button of the preview", () => {
  it("should open the preview, and say that it opens something", () => {
    render(<TooltipProvider><PlayButton /></TooltipProvider>);

    const button = screen.getByRole("button", { name: "Preview" });

    expect(button.getAttribute("aria-haspopup")).toBe("dialog");
    fireEvent.click(button);
    expect(useDialogStore.getState().preview).toBe(true);
  });

  it("should say the shortcut the user gave it in its tooltip, for where it is an icon alone", async () => {
    useSettingsStore.getState().setShortcuts({ "view.preview": [{ mod: false, alt: false, shift: false, key: "f5" }] });
    render(<TooltipProvider><PlayButton /></TooltipProvider>);
    fireEvent.focus(screen.getByRole("button", { name: "Preview" }));

    expect((await screen.findByText("Preview as in the game")).textContent).toBe("Preview as in the gameF5");
  });
});
