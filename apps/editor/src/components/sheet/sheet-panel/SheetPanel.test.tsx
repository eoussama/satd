import { createDocument, createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { EPanel } from "../../../core/enums/panel.enum.ts";
import { ESheetTab } from "../../../core/enums/sheet-tab.enum.ts";
import { showSheet } from "../../../core/panel/sheet.helper.ts";
import { watchText } from "../../../core/sheet/engine.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SheetPanel from "./SheetPanel.tsx";



let stop: () => void;

/**
 * @description
 * List what the header offers, in order
 *
 * @returns The names of its buttons
 */
function offered(): Array<string | null> {
  return screen.getAllByRole("button").map(button => button.getAttribute("aria-label")).slice(0, screen.getAllByRole("button").findIndex(button => button.getAttribute("aria-label") ?.startsWith("Toggle") === true) + 1);
}

describe("the panel of the text", () => {
  beforeEach(() => {
    stop = watchText();
  });

  afterEach(() => {
    stop();
  });

  it("should show nothing while it is collapsed, which it is to start with", () => {
    render(<TooltipProvider><SheetPanel /></TooltipProvider>);

    expect(screen.queryByRole("complementary")).toBeNull();
  });

  it("should show the document as text once it is opened, with the ways to take it out", async () => {
    render(<TooltipProvider><SheetPanel /></TooltipProvider>);
    act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));

    expect(screen.getByRole("complementary", { name: "Text" })).toBeDefined();
    expect(screen.getByRole("tab", { name: "Text" }).getAttribute("aria-selected")).toBe("true");
    expect(offered()).toEqual(["Copy guide for AI chats", "Copy as text", "Save as text", "Toggle text panel"]);

    const field = await screen.findByRole("textbox", { name: "Text of the document" });

    await waitFor(() => expect(field.textContent).toContain("@name \"Untitled\";"));
    expect(screen.getByRole("status").textContent).toBe("No problems");
  });

  it("should show the Pawn code on its other tab, with the ways to take that out and its options, and remember it", async () => {
    act(() => useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "clock" })] })));
    render(<TooltipProvider><SheetPanel /></TooltipProvider>);
    act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));
    fireEvent.click(screen.getByRole("tab", { name: "Pawn" }));

    expect(useSettingsStore.getState().settings.editor.sheetTab).toBe(ESheetTab.PAWN);
    expect(offered()).toEqual(["Options of the code", "Copy as Pawn", "Download as Pawn", "Toggle Pawn code"]);

    const field = await screen.findByRole("textbox", { name: "Exported code" });

    expect(field.textContent).toContain("clock = TextDrawCreate(");

    act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));
    act(() => useSettingsStore.getState().togglePanel(EPanel.SHEET));

    expect(screen.getByRole("tab", { name: "Pawn" }).getAttribute("aria-selected")).toBe("true");
  });

  it("should open the options of the code beside it", async () => {
    act(() => showSheet(ESheetTab.PAWN));
    render(<TooltipProvider><SheetPanel /></TooltipProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Options of the code" }));

    expect(await screen.findByRole("switch", { name: "Functions" })).toBeDefined();
  });
});
