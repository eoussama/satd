import type { JSX } from "react";

import { createDocument, createTextDraw } from "@satd/model";
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ESheetTab } from "../../../core/enums/sheet-tab.enum.ts";
import { showSheet } from "../../../core/panel/sheet.helper.ts";
import { watchText } from "../../../core/sheet/engine.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useScriptStore } from "../../../state/script.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { loadParts, readCode } from "../../../test/code.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SheetTabs from "./SheetTabs.tsx";



let stop: () => void;

/**
 * @description
 * The two tabs, and the one that shows as the settings say it
 *
 * @returns The rendered tabs
 */
function Host(): JSX.Element {
  const tab = useSettingsStore(state => state.settings.editor.sheetTab);

  return (
    <TooltipProvider>
      <button type="button" id="x-text">Text</button>
      <button type="button" id="x-pawn">Pawn</button>
      <SheetTabs tab={tab} id="x" />
    </TooltipProvider>
  );
}

describe("what the tabs of the panel of the text show", () => {
  beforeEach(() => {
    stop = watchText();
    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "clock" })] }));
  });

  afterEach(() => {
    stop();
  });

  it("should be the part of the tab, and nothing of the other until it is looked at", async () => {
    act(() => showSheet(ESheetTab.TEXT));
    render(<Host />);
    await loadParts();

    expect(screen.getAllByRole("tabpanel", { hidden: true })).toHaveLength(1);
    expect(screen.getByRole("tabpanel", { name: "Text" })).toBeDefined();
    expect(useScriptStore.getState().script).toBeNull();
  });

  it("should leave the part that is hidden as it was, and have no code written behind the text", async () => {
    act(() => showSheet(ESheetTab.PAWN));
    render(<Host />);
    await loadParts();

    const field = screen.getByRole("textbox", { name: "Exported code" });

    expect(readCode("Exported code")).toContain("clock = TextDrawCreate(");

    act(() => showSheet(ESheetTab.TEXT));
    await loadParts();

    expect(screen.getByRole("textbox", { name: "Exported code", hidden: true })).toBe(field);
    expect(screen.queryByRole("textbox", { name: "Exported code" })).toBeNull();
    expect(useScriptStore.getState().script).toBeNull();

    act(() => useDocumentStore.getState().change("Rename", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "fuel" })] })));
    act(() => showSheet(ESheetTab.PAWN));
    await waitFor(() => expect(readCode("Exported code")).toContain("fuel = TextDrawCreate("));
  });

  it("should hand the focus to the tab when what had it is hidden", async () => {
    act(() => showSheet(ESheetTab.TEXT));
    render(<Host />);
    await loadParts();
    screen.getByRole("textbox", { name: "Text of the document" }).focus();
    act(() => showSheet(ESheetTab.PAWN));

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Pawn" }));
  });
});
