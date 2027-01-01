import { createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { READING_DELAY } from "../../../core/consts/import.const.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useImportStore } from "../../../state/import.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import { loadParts, readCode, typeCode } from "../../../test/code.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PawnImport from "./PawnImport.tsx";



const SCRIPT = `Logo = TextDrawCreate(1.0, 2.0, "a");
TextDrawAlignment(Logo, 0);
Clock = TextDrawCreate(baseX, 2.0, "b");
`;

/**
 * @description
 * Show the import, with the field its code is typed in
 *
 * @returns A promise that settles once it shows
 */
async function show(): Promise<void> {
  render(<TooltipProvider><PawnImport /></TooltipProvider>);
  await loadParts();
}

/**
 * @description
 * Put code in the field, and let the time pass it takes to be read
 *
 * @param source - The code
 */
function type(source: string): void {
  act(() => typeCode("Pawn code", source));
  act(() => void vi.advanceTimersByTime(READING_DELAY));
}

/**
 * @description
 * Read the names of the TextDraws of the document
 *
 * @returns The names, in order
 */
function names(): Array<string> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.name);
}

describe("the import from Pawn", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should say what comes of the code while there is none, with nothing to import", async () => {
    await show();

    expect(screen.getByText(/listed here first/)).toBeDefined();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Add to the document" }).disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Replace the document" })).toBeNull();
  });

  it("should list what was found, what could not be read and what was guessed, and change nothing", async () => {
    await show();
    type(SCRIPT);

    expect(within(screen.getByRole("list", { name: "TextDraws that were found" })).getAllByRole("button")).toHaveLength(2);
    expect(within(screen.getByRole("list", { name: "Could not be read" })).getByRole("button").textContent).toMatch(/Clock.*Line 3.*baseX/);
    expect(within(screen.getByRole("list", { name: "Guessed" })).getByRole("button").textContent).toMatch(/Logo.*Line 2.*alignment is 0/);
    expect(document.querySelectorAll("[data-slot=code-mark]")).toHaveLength(2);
    expect(names()).toEqual([]);
  });

  it("should tell a screen reader what was found once the code was read", async () => {
    await show();

    const told = document.querySelector("[data-slot=import-reading] [aria-live=polite]");

    expect(told?.textContent).toBe("");
    type(SCRIPT);
    expect(told?.textContent).toBe("TextDraws: 2. Could not be read: 1. Guessed: 1");
    type("main() {}");
    expect(told?.textContent).toBe("No TextDraw found");
  });

  it("should show the colors the code has a name for, tell of them, and bring them in as a palette unless that is switched off", async () => {
    const named = "#define TD_COLOR_GOLD 0xF2C14EFF\nLogo = TextDrawCreate(1.0, 2.0, \"a\");\nTextDrawColor(Logo, TD_COLOR_GOLD);\n";
    const palettes = (): number => useDocumentStore.getState().history.present.state.palettes.length;

    await show();
    type(SCRIPT);

    expect(screen.queryByRole("region", { name: "Named colors" })).toBeNull();

    type(named);

    expect(within(screen.getByRole("region", { name: "Named colors" })).getByText("gold")).toBeDefined();
    expect(document.querySelector("[data-slot=import-reading] [aria-live=polite]")?.textContent).toBe("TextDraws: 1. Named colors: 1");

    fireEvent.click(screen.getByRole("switch", { name: "As a palette" }));
    fireEvent.click(screen.getByRole("button", { name: "Add to the document" }));

    expect(palettes()).toBe(0);

    type(named);
    fireEvent.click(screen.getByRole("button", { name: "Add to the document" }));

    expect(palettes()).toBe(1);
  });

  it("should say so when the code creates nothing, and show no list that is empty", async () => {
    await show();
    type("main() {}");

    expect(screen.getByText("The code creates no TextDraw that can be read.")).toBeDefined();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("should light the lines of what is clicked, until the code changes", async () => {
    await show();
    type(SCRIPT);

    const lit = (): Array<string | null> => Array.from(document.querySelectorAll("[data-slot=code-range]"), line => line.textContent);

    fireEvent.click(within(screen.getByRole("list", { name: "TextDraws that were found" })).getByRole("button", { name: /Clock/ }));

    expect(lit()).toEqual(["Clock = TextDrawCreate(baseX, 2.0, \"b\");"]);

    fireEvent.click(within(screen.getByRole("list", { name: "Guessed" })).getByRole("button"));

    expect(lit()).toEqual(["TextDrawAlignment(Logo, 0);"]);

    type(`\n${SCRIPT}`);

    expect(lit()).toEqual([]);
  });

  it("should add the TextDraws to the document, and say beforehand whose names are taken", async () => {
    act(() => useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "Logo" })] })));
    await show();
    type(SCRIPT);

    expect(screen.getByText("1 has a name the document has already, and gets another when added.")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Add to the document" }));

    expect(names()).toEqual(["Logo", "Logo2", "Clock"]);
  });

  it("should put them in place of what the document has", async () => {
    act(() => useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "Old" })] })));
    await show();
    type(SCRIPT);
    fireEvent.click(screen.getByRole("button", { name: "Replace the document" }));

    expect(names()).toEqual(["Logo", "Clock"]);
  });

  it("should put them in a project of their own, and leave the document as it is on its tab", async () => {
    act(() => useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "Old" })] })));
    await show();
    type(SCRIPT);
    fireEvent.click(screen.getByRole("button", { name: "As a new project" }));

    expect(names()).toEqual(["Logo", "Clock"]);
    expect(useTabsStore.getState().tabs).toHaveLength(2);
    expect(useTabsStore.getState().tabs[0]?.work?.document.history.present.state.textdraws.map(textdraw => textdraw.name)).toEqual(["Old"]);
  });

  it("should import the code as it is, though what was read last is a moment behind", async () => {
    await show();
    type(SCRIPT);
    act(() => typeCode("Pawn code", "Late = TextDrawCreate(1.0, 2.0, \"c\");"));
    fireEvent.click(screen.getByRole("button", { name: "Add to the document" }));

    expect(names()).toEqual(["Late"]);
  });

  it("should show the code of a file with the name of the file", async () => {
    vi.useRealTimers();
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
      Object.defineProperty(this, "files", { value: [new File([SCRIPT], "hud.pwn")] });
      this.dispatchEvent(new Event("change"));
    });
    await show();
    fireEvent.click(screen.getByRole("button", { name: "Open file…" }));

    await screen.findByText("hud.pwn");

    expect(useImportStore.getState().source).toBe(SCRIPT);
    expect(readCode("Pawn code")).toBe(SCRIPT);
    vi.restoreAllMocks();
  });
});
