import type { IDocument, ISettingPlace } from "@satd/model";

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../../state/document.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { editPrefabAlone, makeCard, onPiece, onTextDraw } from "../../../test/settings.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PrefabSettingButton from "./PrefabSettingButton.tsx";



/**
 * @description
 * Read the settings of the prefab
 *
 * @returns Their names
 */
function settings(): ReadonlyArray<string> {
  return useDocumentStore.getState().history.present.state.settings?.map(({ name }) => name) ?? [];
}

/**
 * @description
 * Show the button for something in the prefab
 *
 * @param places - What takes a setting with it
 */
function show(...places: ReadonlyArray<ISettingPlace>): void {
  render(<TooltipProvider><PrefabSettingButton title="Color" toPlaces={(_: IDocument) => places} /></TooltipProvider>);
}

/**
 * @description
 * Open what the button opens
 *
 * @returns A promise that settles with that
 */
async function open(): Promise<HTMLElement> {
  fireEvent.click(screen.getByRole("button"));

  return screen.findByRole("dialog");
}

describe("the button that lets each copy have its own", () => {
  beforeEach(() => {
    editPrefabAlone(makeCard());
  });

  it("should be there in a prefab alone, for what can be a setting", () => {
    show(onTextDraw("title", "color"));
    expect(screen.getByRole("button", { name: "Let each copy have its own color: Color" })).toBeDefined();

    act(() => useProjectStore.setState({ prefab: null }));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("should not be there for what is one of a few values", () => {
    show(onPiece("bar", "direction"));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("should say what the setting is called where there is one, and what it is of", () => {
    show(onPiece("bar", "full"));
    expect(screen.getByRole("button", { name: "Each copy can have its own number: Stock" }).dataset.taken).toBe("stock");
  });

  it("should add one under the name that is there or typed, with Enter or the button", async () => {
    show(onTextDraw("title", "color"));

    const field = within(await open()).getByRole<HTMLInputElement>("textbox", { name: "Name of the new setting" });

    await waitFor(() => expect(document.activeElement).toBe(field));
    expect([field.value, field.selectionStart, field.selectionEnd]).toEqual(["Text color", 0, 10]);

    fireEvent.change(field, { target: { value: " " } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(settings()).toHaveLength(5);

    fireEvent.change(field, { target: { value: "Letters" } });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(settings()).toContain("Letters");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("button", { name: "Each copy can have its own color: Letters" })).toBeDefined();
  });

  it("should have it take one there is, which is offered by its color and its name", async () => {
    show(onTextDraw("title", "color"));

    const others = within(await open()).getByRole("group", { name: "Or use an existing one" });

    expect(within(others).getAllByRole("button").map(button => button.textContent)).toEqual(["Accent"]);
    fireEvent.click(within(others).getByRole("button", { name: "Accent" }));

    expect(screen.getByRole("button", { name: "Each copy can have its own color: Accent" })).toBeDefined();
    expect(useDocumentStore.getState().history.present.state.textdraws.find(({ id }) => id === "title")?.color).toBe(0xF2C14EFF);
  });

  it("should have the name to be typed over where there is one, how often it is used, and the way out", async () => {
    show(onTextDraw("price", "color"));

    const page = await open();

    expect(within(page).getByRole("heading").textContent).toBe("Each copy can have its own color");
    expect(within(page).getByText("Used in 3 places")).toBeDefined();
    expect(within(page).queryByRole("group")).toBeNull();

    const field = within(page).getByRole("textbox", { name: "Name of the setting" });

    fireEvent.change(field, { target: { value: "Main" } });
    fireEvent.blur(field);
    expect(settings()).toContain("Main");

    fireEvent.click(screen.getByRole("button", { name: "Let go of Main, and keep the color" }));
    expect(settings()).toContain("Main");
    expect(screen.getByRole("button", { name: "Let each copy have its own color: Color" })).toBeDefined();
  });

  it("should take the name and stay open while somebody is in another window, and take the next one too", async () => {
    show(onPiece("bar", "full"));

    const readField = (): HTMLInputElement => screen.getByRole<HTMLInputElement>("textbox", { name: "Name of the setting" });

    await open();
    await waitFor(() => expect(document.activeElement).toBe(readField()));

    // The field that had the focus is still the active one as the window loses it.
    for (const name of ["Left", "Ammo"]) {
      fireEvent.change(readField(), { target: { value: name } });
      fireEvent.blur(readField());
      expect(settings()).toContain(name);
      expect(screen.getByRole("dialog")).toBeDefined();
      await waitFor(() => expect(document.activeElement).toBe(readField()));
    }
  });

  it("should keep the name it had where Escape is pressed", async () => {
    show(onTextDraw("price", "color"));

    const field = within(await open()).getByRole("textbox", { name: "Name of the setting" });

    fireEvent.change(field, { target: { value: "Main" } });
    fireEvent.keyDown(field, { key: "Escape" });
    fireEvent.blur(field);

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(settings()).toContain("Accent");
  });
});
