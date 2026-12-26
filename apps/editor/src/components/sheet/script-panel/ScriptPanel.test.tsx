import { createDocument, createTextDraw } from "@satd/model";
import { EPawnTarget, exportPawn } from "@satd/pawn";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { EReach } from "../../../core/enums/reach.enum.ts";
import { ESheetTab } from "../../../core/enums/sheet-tab.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useScriptStore } from "../../../state/script.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { loadParts, readCode } from "../../../test/code.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ScriptPanel from "./ScriptPanel.tsx";



const TEXTDRAWS = [createTextDraw({ id: "a", name: "clock", outline: 1 }), createTextDraw({ id: "b", name: "logo", color: 0xFF0000FF })];

describe("the Pawn code beside the canvas", () => {
  beforeEach(async () => {
    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: TEXTDRAWS }));
    useSettingsStore.getState().setEditor({ sheetTab: ESheetTab.PAWN });
    render(<TooltipProvider><ScriptPanel /></TooltipProvider>);
    await loadParts();
  });

  it("should be for the server that is picked over it, which a second click leaves", async () => {
    expect(screen.getByRole("button", { name: "open.mp" }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "SA-MP" }));
    fireEvent.click(screen.getByRole("button", { name: "SA-MP" }));

    await waitFor(() => expect(readCode("Exported code")).toBe(exportPawn(TEXTDRAWS, { target: EPawnTarget.SAMP }).code));
    expect(screen.getByRole("button", { name: "SA-MP" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("should be of what is selected alone when that is asked for, which it can be while something is", async () => {
    const button = screen.getByRole("button", { name: "Selected only" });

    fireEvent.click(button);

    expect(useScriptStore.getState().reach).toBe(EReach.ALL);

    act(() => useDocumentStore.getState().select(["b"]));
    fireEvent.click(button);

    expect(button.getAttribute("aria-pressed")).toBe("true");
    await waitFor(() => expect(readCode("Exported code")).toBe(exportPawn(TEXTDRAWS.slice(1)).code));

    fireEvent.click(button);

    expect(button.getAttribute("aria-pressed")).toBe("false");
    await waitFor(() => expect(readCode("Exported code")).toBe(exportPawn(TEXTDRAWS).code));
  });

  it("should stay so while nothing is selected and all of it shows, and say it, for it to be turned off then too", async () => {
    const button = screen.getByRole("button", { name: "Selected only" });

    act(() => useDocumentStore.getState().select(["b"]));
    fireEvent.click(button);
    act(() => useDocumentStore.getState().select([]));

    await waitFor(() => expect(readCode("Exported code")).toBe(exportPawn(TEXTDRAWS).code));
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(button.hasAttribute("data-disabled")).toBe(false);

    fireEvent.click(button);

    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(button.hasAttribute("data-disabled")).toBe(true);

    act(() => useDocumentStore.getState().select(["a"]));

    expect(readCode("Exported code")).toBe(exportPawn(TEXTDRAWS).code);
  });
});
