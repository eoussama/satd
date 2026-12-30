import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { addNewTextDraw } from "../../../core/commands/create.helper.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import ExportMenu from "./ExportMenu.tsx";



describe("the menu of what exports", () => {
  it("should offer the Pawn code first, then a picture and the text, and in words the guide that has an AI chat write one", () => {
    render(<ExportMenu />);
    fireEvent.click(screen.getByRole("button", { name: "Export" }));

    expect(screen.getAllByRole("menuitem").map(item => item.textContent?.replace(/(Ctrl|Alt|Shift).*$/, ""))).toEqual([
      "Copy the Pawn code",
      "Export to Pawn…",
      "Export as a picture…",
      "Save as text…",
      "Copy guide for AI chats",
    ]);
  });

  it("should have no code to copy of an empty document, and open the dialog with its options", () => {
    render(<ExportMenu />);
    fireEvent.click(screen.getByRole("button", { name: "Export" }));

    expect(screen.getByRole("menuitem", { name: /^Copy the Pawn code/ }).getAttribute("aria-disabled")).toBe("true");

    act(() => addNewTextDraw(ETextDrawKind.TEXT));
    expect(screen.getByRole("menuitem", { name: /^Copy the Pawn code/ }).getAttribute("aria-disabled")).not.toBe("true");

    fireEvent.click(screen.getByRole("menuitem", { name: /^Export to Pawn/ }));
    expect(useDialogStore.getState().dialog).toBe(EDialog.EXPORT_PAWN);
  });
});
