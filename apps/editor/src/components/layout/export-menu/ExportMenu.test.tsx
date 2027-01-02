import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addNewTextDraw } from "../../../core/commands/create.helper.ts";
import { GUIDE_PART } from "../../../core/consts/part.const.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { giveClipboard } from "../../../test/clipboard.ts";
import ExportMenu from "./ExportMenu.tsx";



describe("the menu of what exports", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should offer the Pawn code first, then a link, a picture and the text, and in words the guide that has an AI chat write one", () => {
    render(<ExportMenu />);
    fireEvent.click(screen.getByRole("button", { name: "Export" }));

    expect(screen.getAllByRole("menuitem").map(item => item.textContent?.replace(/(Ctrl|Alt|Shift).*$/, ""))).toEqual([
      "Copy as Pawn",
      "Export to Pawn…",
      "Copy link",
      "Copy link with a password…",
      "Export as a picture…",
      "Save as text…",
      "Copy guide for AI chats",
    ]);
  });

  it("should have nothing to link to of an empty document, and open the dialog that asks for a password", () => {
    render(<ExportMenu />);
    fireEvent.click(screen.getByRole("button", { name: "Export" }));

    expect(screen.getByRole("menuitem", { name: "Copy link" }).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("menuitem", { name: /^Copy link with a password/ }).getAttribute("aria-disabled")).toBe("true");

    act(() => addNewTextDraw(ETextDrawKind.TEXT));
    fireEvent.click(screen.getByRole("menuitem", { name: /^Copy link with a password/ }));

    expect(useDialogStore.getState().dialog).toBe(EDialog.LOCK_LINK);
  });

  it("should have no code to copy of an empty document, and open the dialog with its options", () => {
    render(<ExportMenu />);
    fireEvent.click(screen.getByRole("button", { name: "Export" }));

    expect(screen.getByRole("menuitem", { name: /^Copy as Pawn/ }).getAttribute("aria-disabled")).toBe("true");

    act(() => addNewTextDraw(ETextDrawKind.TEXT));
    expect(screen.getByRole("menuitem", { name: /^Copy as Pawn/ }).getAttribute("aria-disabled")).not.toBe("true");

    fireEvent.click(screen.getByRole("menuitem", { name: /^Export to Pawn/ }));
    expect(useDialogStore.getState().dialog).toBe(EDialog.EXPORT_PAWN);
  });

  it("should copy the guide in the very click that asks for it, which is all that Safari allows, with what makes it loaded as the menu opened", async () => {
    render(<ExportMenu />);
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    await vi.waitFor(() => expect(GUIDE_PART.get()).not.toBeNull(), { timeout: 15_000 });

    const clipboard = giveClipboard();

    fireEvent.click(screen.getByRole("menuitem", { name: /^Copy guide/ }));

    expect(clipboard.text).toContain("# Writing TextDraw screens as text");
  }, 20_000);
});
