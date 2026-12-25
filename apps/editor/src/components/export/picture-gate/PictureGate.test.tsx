import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import PictureGate from "./PictureGate.tsx";



describe("what stands in for a picture without the files of a game", () => {
  it("should say why there is nothing to paint, and lead to the game files in place of the dialog", () => {
    useDialogStore.getState().openDialog(EDialog.EXPORT_PICTURE);
    render(<PictureGate />);

    expect(screen.getByText("There is nothing true to paint yet")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Game files" }));

    expect(useDialogStore.getState()).toMatchObject({ settings: true, section: ESettingsSection.GAME, dialog: null });
  });
});
