import type { IDocument } from "@satd/model";

import { dropSettings } from "@satd/prefab";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import { editPrefabAlone, makeCard } from "../../../test/settings.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PrefabSettings from "./PrefabSettings.tsx";



/**
 * @description
 * Read the document of the prefab
 *
 * @returns The document
 */
function read(): IDocument {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * List what the rows are called
 *
 * @returns The names of the settings, in order
 */
function rows(): Array<string | null> {
  return screen.queryAllByRole("group").filter(group => group.dataset.setting !== undefined).map(group => group.getAttribute("aria-label"));
}

/**
 * @description
 * Open the menu of a setting
 *
 * @param name - What the setting is called
 * @returns A promise that settles once it is there
 */
async function openMenu(name: string): Promise<void> {
  fireEvent.click(screen.getByRole("button", { name: `More of ${name}` }));
  await screen.findByRole("menu");
}

describe("the section of the settings of a prefab", () => {
  beforeEach(() => {
    editPrefabAlone(makeCard());
    render(<TooltipProvider><PrefabSettings /></TooltipProvider>);
  });

  it("should have a row for each, with its value in the field for what it is", () => {
    expect(rows()).toEqual(["Name", "Price", "Accent", "Stock", "Corner"]);
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toBe("Pistol");
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Accent" }).value).toBe("0xF2C14EFF");
    expect(screen.getByRole("button", { name: "Pick a color for Accent" })).toBeDefined();
  });

  it("should give what takes one the value that is typed", () => {
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Rifle" } });

    expect(read().textdraws.find(({ id }) => id === "title")?.text).toBe("Rifle");

    const field = screen.getByRole("textbox", { name: "Accent" });

    fireEvent.change(field, { target: { value: "#FF0000" } });
    fireEvent.blur(field);

    expect(["price", "bar_fill", "button_fill"].map(id => read().textdraws.find(textdraw => textdraw.id === id)?.color)).toEqual([0xFF0000FF, 0xFF0000FF, 0xFF0000FF]);
  });

  it("should have a name typed over with F2 and a double click, kept with Enter and given up with Escape", () => {
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name" }), { key: "F2" });

    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Name of the setting" });

    expect(document.activeElement).toBe(field);
    fireEvent.change(field, { target: { value: "Title" } });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(rows()[0]).toBe("Title");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "More of Title" }));

    fireEvent.doubleClick(screen.getByText("Price"));
    fireEvent.change(screen.getByRole("textbox", { name: "Name of the setting" }), { target: { value: "Cost" } });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name of the setting" }), { key: "Escape" });

    expect(rows()[1]).toBe("Price");
  });

  it("should move one, and have the keys at the next once one is taken out", async () => {
    await openMenu("Name");
    expect(screen.getByRole("menuitem", { name: "Move up" }).getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(screen.getByRole("menuitem", { name: "Move down" }));
    expect(rows().slice(0, 2)).toEqual(["Price", "Name"]);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

    await openMenu("Name");
    fireEvent.click(screen.getByRole("menuitem", { name: "Remove" }));

    expect(rows()).toEqual(["Price", "Accent", "Stock", "Corner"]);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "More of Accent" })));
  });

  it("should select what takes one", async () => {
    await openMenu("Accent");
    fireEvent.click(screen.getByRole("menuitem", { name: "Select what takes it" }));

    expect([...useDocumentStore.getState().selectedGroups].toSorted()).toEqual(["bar", "button"]);
  });

  it("should say how one is made where there are none", () => {
    act(() => useDocumentStore.getState().change("Remove", dropSettings));

    const section = screen.getByRole("region", { name: "Settings of this prefab" });

    expect(rows()).toEqual([]);
    expect(within(section).getByText(/^Each copy can have its own color or text/)).toBeDefined();
  });
});
