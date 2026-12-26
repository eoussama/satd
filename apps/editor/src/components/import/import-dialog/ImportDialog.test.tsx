import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { PAWN_IMPORT_PART } from "../../../core/consts/part.const.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { findCode, loadParts, readCode, typeCode } from "../../../test/code.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ImportDialog from "./ImportDialog.tsx";



describe("the dialog of the import from Pawn", () => {
  // What it holds is loaded a moment after the editor shows.
  beforeAll(async () => void await PAWN_IMPORT_PART.load());

  it("should show nothing while it is closed", () => {
    render(<TooltipProvider><ImportDialog /></TooltipProvider>);

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("should take what is typed while what it holds is on its way, and go on from it", async () => {
    vi.spyOn(PAWN_IMPORT_PART, "get").mockReturnValueOnce(null);
    render(<TooltipProvider><ImportDialog /></TooltipProvider>);
    act(() => useDialogStore.getState().openDialog(EDialog.IMPORT_PAWN));

    const draft = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Pawn code" });

    fireEvent.change(draft, { target: { value: "a = TextDrawCreate(1.0, 2.0, \"A\");" } });
    await loadParts();
    await loadParts();

    expect(readCode("Pawn code")).toBe("a = TextDrawCreate(1.0, 2.0, \"A\");");
    expect(findCode("Pawn code").state.selection.main.head).toBe(34);
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Add to the document" }).hasAttribute("disabled")).toBe(false));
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
