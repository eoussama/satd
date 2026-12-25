import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { loadParts, readCode, typeCode } from "../../../test/code.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ImportDialog from "./ImportDialog.tsx";



describe("the dialog of the import from Pawn", () => {
  it("should show nothing while it is closed", () => {
    render(<TooltipProvider><ImportDialog /></TooltipProvider>);

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("should have the code there was when it opens again", async () => {
    render(<TooltipProvider><ImportDialog /></TooltipProvider>);
    act(() => useDialogStore.getState().openDialog(EDialog.IMPORT_PAWN));

    const dialog = screen.getByRole("dialog", { name: "Import from Pawn" });

    await loadParts();
    act(() => typeCode("Pawn code", "x;"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));

    expect(useDialogStore.getState().dialog).toBeNull();

    act(() => useDialogStore.getState().openDialog(EDialog.IMPORT_PAWN));

    await screen.findByRole("textbox", { name: "Pawn code" });

    expect(readCode("Pawn code")).toBe("x;");
  });
});
