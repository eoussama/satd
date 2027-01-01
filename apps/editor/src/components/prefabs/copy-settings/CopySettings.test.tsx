import type { IDocument } from "@satd/model";

import { undoLabel } from "@satd/history";
import { changeSetting, settleSettings } from "@satd/prefab";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { selectUnits, toGroupUnit, toTextDrawUnit } from "../../../core/group/unit.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { nest } from "../../../test/groups.ts";
import { follow, keepPalettes, SHOP } from "../../../test/palettes.ts";
import { editCopies, knowPrefabs, makePrefab } from "../../../test/prefabs.ts";
import { giveCopy, makeCard, readGiven } from "../../../test/settings.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PrefabSection from "../prefab-section/PrefabSection.tsx";



const CARD = makeCard();

/**
 * @description
 * Read the document of the project
 *
 * @returns The document
 */
function read(): IDocument {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * Find the field of a setting
 *
 * @param name - What the setting is called
 * @returns The field
 */
function field(name: string): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("textbox", { name });
}

/**
 * @description
 * Type a value in the field of a setting, and keep it
 *
 * @param name - What the setting is called
 * @param value - What is typed
 */
function type(name: string, value: string): void {
  fireEvent.focus(field(name));
  fireEvent.change(field(name), { target: { value } });
  fireEvent.blur(field(name));
}

/**
 * @description
 * List the settings that can be put back
 *
 * @returns What their buttons are called
 */
function backs(): ReadonlyArray<string | null> {
  return screen.queryAllByRole("button", { name: /^Put back (?!what)/ }).filter(button => !button.classList.contains("invisible")).map(button => button.getAttribute("aria-label"));
}

describe("the settings of a prefab on a copy", () => {
  beforeEach(() => {
    knowPrefabs(CARD);
    editCopies(nest("other"), CARD, 0, 100);
    render(<TooltipProvider><PrefabSection /></TooltipProvider>);
    act(() => selectUnits([toGroupUnit("Card 2")]));
  });

  it("should have what the prefab has until it is given something, each as one step", () => {
    expect([field("Name").value, field("Accent").value]).toEqual(["Pistol", "0xF2C14EFF"]);
    expect(backs()).toEqual([]);

    type("Name", "Rifle");
    type("Accent", "#E5484D");

    expect([readGiven("Card 2", "name"), readGiven("Card 2", "accent")]).toEqual(["Rifle", 0xE5484DFF]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Change Accent");
    expect(read().textdraws.filter(({ name }) => ["title2", "price2", "price"].includes(name)).map(({ color, text }) => [text, color])).toEqual([["$1,200", 0xF2C14EFF], ["Rifle", 0xE1E1E1FF], ["$1,200", 0xE5484DFF]]);
    expect(backs()).toEqual(["Put back Name", "Put back Accent"]);
  });

  it("should list nothing of it among what was changed by hand, and put it back by itself or with everything", () => {
    type("Name", "Rifle");
    type("Price", "$5");

    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.queryByText(/^It is as the original/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Put back Name" }));
    expect(field("Name").value).toBe("Pistol");
    expect(document.activeElement).toBe(screen.getByRole("group", { name: "Settings of the prefab" }));
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Put back");

    fireEvent.click(screen.getByRole("button", { name: "Put back what was changed" }));
    expect(backs()).toEqual([]);
    expect(screen.getByText("It is as the original, in its own place.")).toBeDefined();
  });

  it("should be told of on the parts that have it as what the copy was given, and not as if nothing were other about them", () => {
    act(() => giveCopy("Card", "name", "Rifle"));

    for (const [id, words] of [["title", "It has what the copy was given. Nothing else was changed on it."], ["price", "Nothing was changed on it."]] as const) {
      act(() => selectUnits([toTextDrawUnit(id)]));
      expect(screen.getByText(words)).toBeDefined();
    }

    // What is ready-made in the prefab takes one for its parts.
    act(() => giveCopy("Card", "accent", 0x112233FF));
    act(() => selectUnits([toTextDrawUnit("button_fill")]));
    expect(screen.getByText("It has what the copy was given. Nothing else was changed on it.")).toBeDefined();
    act(() => selectUnits([toTextDrawUnit("button_label")]));
    expect(screen.getByText("Nothing was changed on it.")).toBeDefined();
  });

  it("should show what several share and that they differ, and give something to all of them", () => {
    act(() => {
      giveCopy("Card 2", "name", "Rifle");
      selectUnits([toGroupUnit("Card"), toGroupUnit("Card 2")]);
    });

    expect([field("Name").value, field("Name").placeholder, field("Price").value]).toEqual(["", "Mixed", "$1,200"]);
    expect(backs()).toEqual(["Put back Name"]);

    type("Price", "$9");
    expect([readGiven("Card", "price"), readGiven("Card 2", "price")]).toEqual(["$9", "$9"]);
  });

  it("should be there for whole copies of one prefab alone", () => {
    const other = makePrefab();

    act(() => {
      knowPrefabs(other);
      editCopies(read(), other, 300);
      selectUnits([toGroupUnit("Card"), toGroupUnit("Button")]);
    });
    expect(screen.queryByRole("textbox")).toBeNull();

    act(() => selectUnits([toTextDrawUnit("title2")]));
    expect(screen.getByRole("region", { name: "In a copy of Card" })).toBeDefined();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("should be off on a copy that is behind, and on one that is locked", () => {
    const document = settleSettings(CARD.document, changeSetting(CARD.document, "name", { given: { value: "Knife" } }));

    act(() => useDocumentStore.getState().setLocked(useDocumentStore.getState().selection, true));
    expect(field("Name").closest("fieldset")?.disabled).toBe(true);
    expect(screen.getByText("It is locked. Unlock it to change what it is set to.")).toBeDefined();

    act(() => useDocumentStore.getState().setLocked(useDocumentStore.getState().selection, false));
    expect(field("Name").closest("fieldset")?.disabled).toBe(false);

    act(() => knowPrefabs({ ...CARD, document, version: 2000, shaped: 2000 }));
    expect(screen.getByText("The prefab was changed since.")).toBeDefined();
    expect(field("Name").closest("fieldset")?.disabled).toBe(true);
  });

  it("should follow a color of a palette, and nothing anymore once it is given another", () => {
    act(() => {
      keepPalettes(SHOP);
      useDocumentStore.getState().change("Use", document => ({ ...document, palettes: [SHOP] }));
    });

    type("Accent", "gold");
    expect(read().groups.find(({ id }) => id === "Card 2")?.copy?.named).toEqual({ accent: follow("gold") });
    expect(read().textdraws.find(({ name }) => name === "bar_fill2")?.named).toEqual({ color: follow("gold") });
    expect(field("Accent").value).toBe("gold");

    type("Accent", "#123456");
    expect(read().groups.find(({ id }) => id === "Card 2")?.copy).not.toHaveProperty("named");
    expect(readGiven("Card 2", "accent")).toBe(0x123456FF);
  });
});

describe("a copy of a prefab whose color follows a palette", () => {
  it("should be free of it once it is given a color of its own, and follow it with an alpha of its own", () => {
    const named = { ...CARD.document, palettes: [SHOP], settings: CARD.document.settings?.map(setting => setting.id === "accent" ? { ...setting, named: follow("gold") } : setting) };
    const card = { ...CARD, document: settleSettings(CARD.document, named) };

    knowPrefabs(card);
    editCopies({ ...nest("other"), palettes: [SHOP] }, card, 0);
    render(<TooltipProvider><PrefabSection /></TooltipProvider>);
    act(() => selectUnits([toGroupUnit("Card")]));
    expect(field("Accent").value).toBe("gold");

    type("Accent", "#123456");
    expect(readGiven("Card", "accent")).toBe(0x123456FF);
    expect(read().groups.find(({ id }) => id === "Card")?.copy).not.toHaveProperty("named");

    act(() => useDocumentStore.getState().undo());
    type("Accent", "0xF2C14E80");
    expect(read().groups.find(({ id }) => id === "Card")?.copy?.named).toEqual({ accent: follow("gold", 0x80) });
  });
});
