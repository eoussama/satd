import type { ITestClipboard } from "../../../test/clipboard.ts";

import { createTextDraw, EScope } from "@satd/model";
import { EFloatStyle, exportPawn } from "@satd/pawn";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LONG_SCRIPT, WRITING_DELAY } from "../../../core/consts/export.const.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { giveClipboard } from "../../../test/clipboard.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PawnExport from "./PawnExport.tsx";



const TEXTDRAWS = [
  createTextDraw({ id: "a", name: "Speed", text: "128", letterSize: { x: 0.29, y: 1 } }),
  createTextDraw({ id: "b", name: "my unit", text: "km/h", scope: EScope.PLAYER }),
];

let clipboard: ITestClipboard;

/**
 * @description
 * Render what the dialog holds, for the document of the tests
 */
function mount(): void {
  act(() => useDocumentStore.getState().change("Fill", document => ({ ...document, name: "Speedometer", textdraws: TEXTDRAWS })));
  render(<TooltipProvider><PawnExport /></TooltipProvider>);
}

/**
 * @description
 * Read the code that shows
 *
 * @returns The code
 */
function shown(): string {
  return [...screen.getByRole("region", { name: "Exported code" }).querySelectorAll("pre")].map(block => block.textContent).join("");
}

describe("the export to Pawn", () => {
  beforeEach(() => {
    clipboard = giveClipboard();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should show the code the document becomes, and say what file it is and how long", () => {
    mount();

    expect(shown()).toBe(exportPawn(TEXTDRAWS).code);
    expect(screen.getByText(/^Speedometer\.pwn, 2 TextDraws, \d+ lines$/)).toBeDefined();
  });

  it("should write a long script again once nothing is typed anymore, and copy it as the options are at any time", async () => {
    vi.useFakeTimers();

    const textdraws = Array.from({ length: LONG_SCRIPT + 1 }, (_, index) => createTextDraw({ id: `${index}`, name: `td${index}` }));

    act(() => useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws })));
    act(() => useExportStore.getState().setPawn({ functions: true }));
    render(<TooltipProvider><PawnExport /></TooltipProvider>);
    fireEvent.change(screen.getByRole("textbox", { name: "Function name" }), { target: { value: "Hud" } });

    expect(shown()).toContain("CreateGlobalTextDraws()");

    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await act(async () => vi.advanceTimersByTimeAsync(0));

    expect(clipboard.text).toBe(exportPawn(textdraws, { functions: true, functionName: "Hud" }).code);
    expect(shown()).toContain("CreateGlobalTextDraws()");

    act(() => void vi.advanceTimersByTime(WRITING_DELAY));

    expect(shown()).toContain("CreateGlobalHud()");
  });

  it("should write what is hidden in the editor too, and say so", () => {
    mount();
    act(() => useDocumentStore.getState().setHidden(["a"], true));

    expect(shown()).toBe(exportPawn(TEXTDRAWS).code);
    expect(screen.getByText(/2 TextDraws, 1 of them hidden here, \d+ lines$/)).toBeDefined();
  });

  it("should write the code again as an option changes, and keep the option with the project", () => {
    mount();
    fireEvent.click(screen.getByRole("switch", { name: "Functions" }));

    expect(shown()).toBe(exportPawn(TEXTDRAWS, { functions: true }).code);
    expect(useExportStore.getState().settings.pawn.functions).toBe(true);
  });

  it("should put the options back as they come, once one was changed", () => {
    mount();

    expect(screen.queryByRole("button", { name: "Reset the options" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Classic" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset the options" }));

    expect(shown()).toBe(exportPawn(TEXTDRAWS).code);
    expect(screen.queryByRole("button", { name: "Reset the options" })).toBeNull();
  });

  it("should write what is selected alone when that is asked for, and offer it only then", () => {
    mount();

    expect(screen.queryByRole("group", { name: "TextDraws" })).toBeNull();

    act(() => useDocumentStore.getState().select(["b"]));
    fireEvent.click(within(screen.getByRole("group", { name: "TextDraws" })).getByRole("button", { name: "Selected 1" }));

    expect(shown()).toBe(exportPawn([TEXTDRAWS[1]!]).code);
    expect(screen.getByText(/1 TextDraw, 3 lines$/)).toBeDefined();
  });

  it("should list what could not be written as it is under the name of its TextDraw, and light its lines when it is clicked", () => {
    mount();

    const list = screen.getByRole("list", { name: "Could not be written as it is" });

    expect(within(list).getAllByRole("button").map(note => note.textContent)).toEqual([expect.stringMatching(/^Warning: my unit.*exported as my_unit\.$/)]);
    expect(document.querySelector("[data-slot=code-range]")).toBeNull();

    act(() => useExportStore.getState().setPawn({ floatStyle: EFloatStyle.CLASSIC }));

    expect(screen.getByRole("heading", { name: "Could not be written as it is 2" })).toBeDefined();

    fireEvent.click(within(list).getByRole("button", { name: /Speed/ }));

    const line = shown().split("\n").indexOf("Speed = TextDrawCreate(0.000000, 0.000000, \"128\");");

    expect(document.querySelector<HTMLElement>("[data-slot=code-range]")?.style.top).toBe(`${8 + line * 18}px`);
    expect(document.querySelectorAll("[data-slot=code-mark]")).toHaveLength(2);
  });

  it("should copy the code as it is written, and not as it is shown", async () => {
    mount();
    act(() => useExportStore.getState().setPawn({ lineEnding: "\r\n" }));
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));

    await vi.waitFor(() => expect(clipboard.text).toBe(exportPawn(TEXTDRAWS, { lineEnding: "\r\n" }).code));
    expect(clipboard.text).toContain("\r\n");
  });

  it("should download the code as a script named after the project", async () => {
    const names: Array<string> = [];
    const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");

    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Download" }));

    expect(names).toEqual(["Speedometer.pwn"]);
    expect(await (create.mock.calls[0]?.[0] as Blob).text()).toBe(exportPawn(TEXTDRAWS).code);
  });

  it("should have nothing to copy or to download of a document with no TextDraw, and say so", () => {
    render(<TooltipProvider><PawnExport /></TooltipProvider>);

    expect(screen.getByText("There is no code yet")).toBeDefined();
    expect(screen.queryByRole("region")).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Copy" }).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Download" }).disabled).toBe(true);
  });
});
