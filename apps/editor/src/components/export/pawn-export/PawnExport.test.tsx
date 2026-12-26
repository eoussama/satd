import type { ITestClipboard } from "../../../test/clipboard.ts";

import { createTextDraw, EScope } from "@satd/model";
import { EFloatStyle, EPawnTarget, exportPawn } from "@satd/pawn";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { giveClipboard } from "../../../test/clipboard.ts";
import { loadParts, readCode } from "../../../test/code.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PawnExport from "./PawnExport.tsx";



const TEXTDRAWS = [
  createTextDraw({ id: "a", name: "Speed", text: "128", letterSize: { x: 0.29, y: 1 } }),
  createTextDraw({ id: "b", name: "my unit", text: "km/h", scope: EScope.PLAYER }),
];

let clipboard: ITestClipboard;

/**
 * @description
 * Render what the dialog holds, for the document of the tests, and wait for the field the code shows in
 *
 * @returns A promise that settles once it shows
 */
async function mount(): Promise<void> {
  act(() => useDocumentStore.getState().change("Fill", document => ({ ...document, name: "Speedometer", textdraws: TEXTDRAWS })));
  render(<TooltipProvider><PawnExport /></TooltipProvider>);
  await loadParts();
}

/**
 * @description
 * Read the code that shows
 *
 * @returns The code
 */
function shown(): string {
  return readCode("Exported code");
}

/**
 * @description
 * Check that some code shows, now or in a moment: a change is written with the next frame
 *
 * @param code - The code
 * @returns A promise that settles once it does
 */
async function expectShown(code: string): Promise<void> {
  await waitFor(() => expect(shown()).toBe(code));
}

describe("the export to Pawn", () => {
  beforeEach(() => {
    clipboard = giveClipboard();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should show the code the document becomes, and say what file it is and how long", async () => {
    await mount();

    expect(shown()).toBe(exportPawn(TEXTDRAWS).code);
    expect(screen.getByText(/^Speedometer\.pwn, 2 TextDraws, \d+ lines$/)).toBeDefined();
  });

  it("should copy the code as the options are at any time, and show that then", async () => {
    await mount();
    act(() => useExportStore.getState().setPawn({ functions: true }));
    fireEvent.change(screen.getByRole("textbox", { name: "Function name" }), { target: { value: "Hud" } });
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));

    const { code } = exportPawn(TEXTDRAWS, { functions: true, functionName: "Hud" });

    await vi.waitFor(() => expect(clipboard.text).toBe(code));
    expect(shown()).toBe(code);
  });

  it("should write what is hidden in the editor too, and say so", async () => {
    await mount();
    act(() => useDocumentStore.getState().setHidden(["a"], true));

    expect(shown()).toBe(exportPawn(TEXTDRAWS).code);
    expect(screen.getByText(/2 TextDraws, 1 of them hidden here, \d+ lines$/)).toBeDefined();
  });

  it("should write the code again as an option changes, and keep the option with the project", async () => {
    await mount();
    fireEvent.click(screen.getByRole("switch", { name: "Functions" }));
    await expectShown(exportPawn(TEXTDRAWS, { functions: true }).code);
    expect(useExportStore.getState().settings.pawn.functions).toBe(true);
  });

  it("should write the code for the server that is picked", async () => {
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "SA-MP" }));
    await expectShown(exportPawn(TEXTDRAWS, { target: EPawnTarget.SAMP }).code);
  });

  it("should put the options back as they come, once one was changed", async () => {
    await mount();

    expect(screen.queryByRole("button", { name: "Reset the options" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Classic" }));
    await expectShown(exportPawn(TEXTDRAWS, { floatStyle: EFloatStyle.CLASSIC }).code);
    fireEvent.click(screen.getByRole("button", { name: "Reset the options" }));
    await expectShown(exportPawn(TEXTDRAWS).code);
    expect(screen.queryByRole("button", { name: "Reset the options" })).toBeNull();
  });

  it("should write what is selected alone when that is asked for, and offer it only then", async () => {
    await mount();

    expect(screen.queryByRole("group", { name: "TextDraws" })).toBeNull();

    act(() => useDocumentStore.getState().select(["b"]));
    fireEvent.click(within(screen.getByRole("group", { name: "TextDraws" })).getByRole("button", { name: "Selected 1" }));

    await expectShown(exportPawn([TEXTDRAWS[1]!]).code);
    expect(screen.getByText(/1 TextDraw, 3 lines$/)).toBeDefined();
  });

  it("should list what could not be written as it is under the name of its TextDraw, and mark its lines when it is clicked", async () => {
    await mount();

    const list = screen.getByRole("list", { name: "Could not be written as it is" });

    expect(within(list).getAllByRole("button").map(note => note.textContent)).toEqual([expect.stringMatching(/^Warning: my unit.*exported as my_unit\.$/)]);
    expect(document.querySelector(".cm-picked")).toBeNull();

    act(() => useExportStore.getState().setPawn({ floatStyle: EFloatStyle.CLASSIC }));
    await waitFor(() => expect(screen.getByRole("button", { name: "2 could not be written as they are" })).toBeDefined());

    const note = within(list).getByRole("button", { name: /Speed/ });

    fireEvent.click(note);

    expect(note.getAttribute("aria-current")).toBe("true");
    expect(Array.from(document.querySelectorAll(".cm-picked"), line => line.textContent)).toEqual(["Speed = TextDrawCreate(0.000000, 0.000000, \"128\");", "TextDrawLetterSize(Speed, 0.289999, 1.000000);"]);
    expect(document.querySelectorAll("[data-slot=code-mark]")).toHaveLength(2);
    expect(useDocumentStore.getState().selection).toEqual([]);
  });

  it("should copy the code as it is written, and not as it is shown", async () => {
    await mount();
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
    await mount();
    fireEvent.click(screen.getByRole("button", { name: "Download" }));

    await vi.waitFor(() => expect(names).toEqual(["Speedometer.pwn"]));
    expect(await (create.mock.calls[0]?.[0] as Blob).text()).toBe(exportPawn(TEXTDRAWS).code);
  });

  it("should have nothing to copy or to download of a document with no TextDraw, and say so", async () => {
    render(<TooltipProvider><PawnExport /></TooltipProvider>);
    await loadParts();

    expect(screen.getByRole("textbox", { name: "Exported code" }).textContent).toContain("There is no code yet");
    expect(screen.getByRole("button", { name: "Nothing to write" })).toBeDefined();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Copy" }).disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Download" }).disabled).toBe(true);
  });
});
