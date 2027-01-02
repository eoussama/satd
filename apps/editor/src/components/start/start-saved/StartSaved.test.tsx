import { createDocument, createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PALETTES_PART } from "../../../core/consts/part.const.ts";
import { showStart, startProject } from "../../../core/project/session.helper.ts";
import { saveAsTemplate } from "../../../core/start/own.helper.ts";
import { closeDatabase } from "../../../core/storage/database.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { usePaletteStore } from "../../../state/palette.state.ts";
import { createFakeIndexedDb } from "../../../test/indexeddb.ts";
import { knowPrefabs, makePrefab } from "../../../test/prefabs.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import StartSaved from "./StartSaved.tsx";



/**
 * @description
 * List what shows
 *
 * @returns The headings, with the names of the templates and of the palettes
 */
function read(): object {
  const list = (slot: string): Array<string | null | undefined> => [...document.querySelectorAll(`[data-slot=${slot}]`)].map(one => one.querySelector("[title]")?.getAttribute("title"));

  return { headings: screen.queryAllByRole("heading").map(({ textContent }) => textContent), templates: list("saved-template"), palettes: list("saved-palette") };
}

/**
 * @description
 * Open the menu of something saved and click an item of it
 *
 * @param name - What it is called
 * @param item - The item
 * @returns A promise that settles once it is clicked
 */
async function pick(name: string, item: string): Promise<void> {
  fireEvent.click(screen.getByRole("button", { name: `More of ${name}` }));
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
}

describe("what the user saved, on the start page", () => {
  const { ask } = useDialogStore.getState();

  beforeEach(async () => {
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    await PALETTES_PART.load();

    for (const name of ["Talk", "Player list"]) {
      startProject();
      useDocumentStore.getState().open(createDocument({ name, textdraws: [createTextDraw({ id: "a", name: "A" })] }));
      await saveAsTemplate();
    }

    knowPrefabs(makePrefab("p1", "Button"));
    usePaletteStore.setState({ palettes: [{ id: "c1", name: "Night", colors: Array.from({ length: 9 }, (_, index) => ({ id: `${index}`, name: `c${index}`, color: 0xFF0000FF })) }] });
    showStart("one");
    render(<TooltipProvider><StartSaved /></TooltipProvider>);
  });

  afterEach(() => {
    useDialogStore.setState({ ask });
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should be in one place, each kind under its name", () => {
    expect(read()).toEqual({ headings: ["Your templates", "Prefabs", "Palettes"], templates: ["Player list", "Talk"], palettes: ["Night"] });
    expect(screen.getByText("+1")).toBeDefined();
    expect(screen.getByText("9 colors")).toBeDefined();
  });

  it("should be found by a part of its name, and leave out the kinds nothing was found of", () => {
    const search = screen.getByRole("searchbox", { name: "Find something saved" });

    fireEvent.change(search, { target: { value: "LIST" } });

    expect(read()).toEqual({ headings: ["Your templates"], templates: ["Player list"], palettes: [] });

    fireEvent.change(search, { target: { value: "zzz" } });

    expect(read()).toMatchObject({ headings: [] });
    expect(screen.getByRole("status").textContent).toBe("Nothing saved is called zzz");
  });

  it("should take another name with Enter, and keep the one it has with Escape", async () => {
    await pick("Talk", "Rename");

    const field = screen.getByRole("textbox", { name: "Name of the template" });

    fireEvent.change(field, { target: { value: "Mechanic" } });
    fireEvent.keyDown(field, { key: "Enter" });
    await waitFor(() => expect(read()).toMatchObject({ templates: ["Mechanic", "Player list"] }));

    await pick("Night", "Rename");

    const other = screen.getByRole("textbox", { name: "Name of the palette" });

    fireEvent.change(other, { target: { value: "Day" } });
    fireEvent.keyDown(other, { key: "Escape" });

    expect(read()).toMatchObject({ palettes: ["Night"] });
  });

  it("should be gone once it is deleted", async () => {
    act(() => useDialogStore.setState({ ask: async () => Promise.resolve("confirm") }));
    await pick("Talk", "Delete");
    await waitFor(() => expect(read()).toMatchObject({ templates: ["Player list"] }));
    await pick("Night", "Delete");
    await waitFor(() => expect(read()).toMatchObject({ headings: ["Your templates", "Prefabs"] }));
  });

  it("should begin a project with a template", async () => {
    fireEvent.click(screen.getByRole("button", { name: "Begin with Talk" }));
    await waitFor(() => expect(useDocumentStore.getState().history.present.state.name).toBe("Talk"));
  });
});
