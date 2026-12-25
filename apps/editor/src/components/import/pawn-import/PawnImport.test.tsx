import { createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { READING_DELAY } from "../../../core/consts/import.const.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useImportStore } from "../../../state/import.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PawnImport from "./PawnImport.tsx";



const SCRIPT = `Logo = TextDrawCreate(1.0, 2.0, "a");
TextDrawAlignment(Logo, 0);
Clock = TextDrawCreate(baseX, 2.0, "b");
`;

/**
 * @description
 * Put code in the field, and let the time pass it takes to be read
 *
 * @param source - The code
 */
function type(source: string): void {
  fireEvent.change(screen.getByRole("textbox", { name: "Pawn code" }), { target: { value: source } });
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

  it("should say what comes of the code while there is none, with nothing to import", () => {
    render(<TooltipProvider><PawnImport /></TooltipProvider>);

    expect(screen.getByText(/listed here first/)).toBeDefined();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Add to the document" }).disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Replace the document" })).toBeNull();
  });

  it("should list what was found, what could not be read and what was guessed, and change nothing", () => {
    render(<TooltipProvider><PawnImport /></TooltipProvider>);
    type(SCRIPT);

    expect(within(screen.getByRole("list", { name: "TextDraws that were found" })).getAllByRole("button")).toHaveLength(2);
    expect(within(screen.getByRole("list", { name: "Could not be read" })).getByRole("button").textContent).toMatch(/Clock.*Line 3.*baseX/);
    expect(within(screen.getByRole("list", { name: "Guessed" })).getByRole("button").textContent).toMatch(/Logo.*Line 2.*alignment is 0/);
    expect(document.querySelectorAll("[data-slot=code-mark]")).toHaveLength(2);
    expect(names()).toEqual([]);
  });

  it("should say so when the code creates nothing, and show no list that is empty", () => {
    render(<TooltipProvider><PawnImport /></TooltipProvider>);
    type("main() {}");

    expect(screen.getByText("The code creates no TextDraw that can be read.")).toBeDefined();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("should light the lines of what is clicked, until the code changes", () => {
    render(<TooltipProvider><PawnImport /></TooltipProvider>);
    type(SCRIPT);

    const top = (): string | undefined => document.querySelector<HTMLElement>("[data-slot=code-range]")?.style.top;

    fireEvent.click(within(screen.getByRole("list", { name: "TextDraws that were found" })).getByRole("button", { name: /Clock/ }));

    expect(top()).toBe("44px");

    fireEvent.click(within(screen.getByRole("list", { name: "Guessed" })).getByRole("button"));

    expect(top()).toBe("26px");

    type(`\n${SCRIPT}`);

    expect(top()).toBeUndefined();
  });

  it("should add the TextDraws to the document, and say beforehand whose names are taken", () => {
    act(() => useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "Logo" })] })));
    render(<TooltipProvider><PawnImport /></TooltipProvider>);
    type(SCRIPT);

    expect(screen.getByText("1 has a name the document has already, and gets another when added.")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Add to the document" }));

    expect(names()).toEqual(["Logo", "Logo2", "Clock"]);
  });

  it("should put them in place of what the document has", () => {
    act(() => useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [createTextDraw({ id: "a", name: "Old" })] })));
    render(<TooltipProvider><PawnImport /></TooltipProvider>);
    type(SCRIPT);
    fireEvent.click(screen.getByRole("button", { name: "Replace the document" }));

    expect(names()).toEqual(["Logo", "Clock"]);
  });

  it("should import the code as it is, though what was read last is a moment behind", () => {
    render(<TooltipProvider><PawnImport /></TooltipProvider>);
    type(SCRIPT);
    fireEvent.change(screen.getByRole("textbox", { name: "Pawn code" }), { target: { value: "Late = TextDrawCreate(1.0, 2.0, \"c\");" } });
    fireEvent.click(screen.getByRole("button", { name: "Add to the document" }));

    expect(names()).toEqual(["Late"]);
  });

  it("should show the code of a file with the name of the file", async () => {
    vi.useRealTimers();
    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
      Object.defineProperty(this, "files", { value: [new File([SCRIPT], "hud.pwn")] });
      this.dispatchEvent(new Event("change"));
    });
    render(<TooltipProvider><PawnImport /></TooltipProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Open file…" }));

    await screen.findByText("hud.pwn");

    expect(useImportStore.getState().source).toBe(SCRIPT);
    vi.restoreAllMocks();
  });
});
