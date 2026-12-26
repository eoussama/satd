import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";

import { PAWN_EXPORT_PART } from "../../../core/consts/part.const.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PawnDialog from "./PawnDialog.tsx";



describe("the dialog of the export to Pawn", () => {
  // What it holds is loaded a moment after the editor shows.
  beforeAll(async () => void await PAWN_EXPORT_PART.load());

  it("should show nothing while it is closed, or while another dialog is open", () => {
    render(<TooltipProvider><PawnDialog /></TooltipProvider>);

    expect(screen.queryByRole("dialog")).toBeNull();

    act(() => useDialogStore.getState().openDialog(EDialog.IMPORT_PAWN));

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("should open over the editor, and close from the button at its corner", () => {
    render(<TooltipProvider><PawnDialog /></TooltipProvider>);
    act(() => useDialogStore.getState().openDialog(EDialog.EXPORT_PAWN));

    const dialog = screen.getByRole("dialog", { name: "Export to Pawn" });

    expect(within(dialog).getByRole("group", { name: "Server" })).toBeDefined();

    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));

    expect(useDialogStore.getState().dialog).toBeNull();
  });
});
