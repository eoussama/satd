import { createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { addTextDraw } from "../../../core/document/document.helper.ts";
import { selectUnits, toGroupUnit, toTextDrawUnit } from "../../../core/group/unit.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { usePrefabStore } from "../../../state/prefab.state.ts";
import { nest } from "../../../test/groups.ts";
import { editCopies, knowPrefabs, makePrefab, revisePrefab } from "../../../test/prefabs.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PrefabSection from "./PrefabSection.tsx";



const BUTTON = makePrefab();

/**
 * @description
 * Change a TextDraw of the document
 *
 * @param id - The id of the TextDraw
 * @param text - What it says then
 */
function say(id: string, text: string): void {
  act(() => useDocumentStore.getState().change("Set text", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === id ? { ...textdraw, text, color: 0xFF0000FF } : textdraw) })));
}

/**
 * @description
 * List what the section says was changed
 *
 * @returns Each change
 */
function changes(): Array<string | null> {
  return screen.queryAllByRole("listitem").map(item => item.textContent);
}

describe("the section of the properties for a copy of a prefab", () => {
  beforeEach(() => {
    knowPrefabs(BUTTON);
    editCopies(nest("a"), BUTTON, 0, 200);
    render(<TooltipProvider><PrefabSection /></TooltipProvider>);
  });

  it("should not be there for what is of no copy, nor for one of a prefab that is gone", () => {
    act(() => selectUnits([toTextDrawUnit("a")]));
    expect(screen.queryByRole("region")).toBeNull();

    act(() => selectUnits([toGroupUnit("Button")]));
    expect(screen.getByRole("region", { name: "Copy of Button" })).toBeDefined();

    act(() => usePrefabStore.getState().forget("p1"));
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("should say which prefab it is of, and lead to the original and out of following it", () => {
    act(() => selectUnits([toGroupUnit("Button")]));

    expect(within(screen.getByRole("region")).getAllByRole("button").map(button => button.textContent)).toEqual(["Edit the original", "Make unique"]);
    expect(screen.getByText("It is as the original, in its own place.")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Make unique" }));

    expect(screen.queryByRole("region")).toBeNull();
    expect(useDocumentStore.getState().history.present.state.groups.find(({ id }) => id === "Button")).toEqual({ id: "Button", name: "Button", group: null });
  });

  it("should say that something was put into it, which is no change of what is the prefab's", () => {
    act(() => {
      useDocumentStore.getState().change("Add", document => addTextDraw(document, createTextDraw({ id: "new", name: "new" }), "Button"));
      selectUnits([toGroupUnit("Button")]);
    });

    expect(screen.getByText("It is as the original, with something put into it.")).toBeDefined();
  });

  it("should list what was changed on it, and put back one of it or all, with the focus staying there", () => {
    act(() => selectUnits([toGroupUnit("Button")]));
    say("label", "Mine");

    expect(changes()).toEqual(["labelText", "labelColor"]);

    fireEvent.click(screen.getByRole("button", { name: "Put back label: text" }));

    expect(changes()).toEqual(["labelColor"]);
    expect(document.activeElement).toBe(screen.getByRole("list", { name: "Changed on this copy" }));
    expect(useDocumentStore.getState().history.present.state.textdraws.find(({ id }) => id === "label")?.text).toBe("Button");

    say("back", "hud:arrow");
    fireEvent.click(screen.getByRole("button", { name: "Put back what was changed" }));

    expect(changes()).toEqual([]);
  });

  it("should list what was changed on the part of it that is selected", () => {
    say("label", "Mine");
    say("back", "hud:arrow");
    act(() => selectUnits([toTextDrawUnit("label")]));

    expect(screen.getByRole("region", { name: "In a copy of Button" })).toBeDefined();
    expect(changes()).toEqual(["labelText", "labelColor"]);
  });

  it("should say that it is behind, and bring it up to date before anything is put back", () => {
    act(() => selectUnits([toGroupUnit("Button")]));
    say("label", "Mine");
    act(() => knowPrefabs(revisePrefab(BUTTON, "back", { text: "hud:arrow" })));

    expect(screen.getByText("The prefab was changed since.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Put back label: text" }).getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Bring up to date" }));

    expect(screen.queryByText("The prefab was changed since.")).toBeNull();
    expect(useDocumentStore.getState().history.present.state.textdraws.filter(({ part }) => part === "back").map(({ text }) => text)).toEqual(["hud:arrow", BUTTON.document.textdraws[0]?.text]);
    expect(changes()).toEqual(["labelText", "labelColor"]);
  });

  it("should say that the prefab here is older than the copy, as in a project of somebody who changed it since, and put nothing back then", () => {
    const newer = revisePrefab(BUTTON, "back", { text: "hud:arrow" });

    act(() => {
      editCopies(nest("a"), newer, 0);
      selectUnits([toGroupUnit("Button")]);
    });
    expect(screen.getByText("The prefab in this browser is older than this copy.")).toBeDefined();
    expect(screen.getByText("Nothing was changed on it.")).toBeDefined();

    say("label", "Mine");
    fireEvent.click(screen.getByRole("button", { name: "Put back label: text" }));

    expect(changes()).toEqual(["labelText", "labelColor"]);
    expect(screen.getByRole("button", { name: "Put back what was changed" }).getAttribute("aria-disabled")).toBe("true");
    expect(useDocumentStore.getState().history.present.state.textdraws.find(({ id }) => id === "back")?.text).toBe("hud:arrow");

    act(() => knowPrefabs(newer));
    fireEvent.click(screen.getByRole("button", { name: "Put back label: text" }));

    expect(changes()).toEqual(["labelColor"]);
  });

  it("should say neither where the two have the same, whichever is in the later version", () => {
    act(() => selectUnits([toGroupUnit("Button")]));

    for (const version of [BUTTON.version + 1, BUTTON.version - 1]) {
      act(() => knowPrefabs({ ...BUTTON, version, shaped: version }));

      expect(screen.getByText("It is as the original, in its own place.")).toBeDefined();
      expect(screen.queryByRole("button", { name: "Bring up to date" })).toBeNull();
    }
  });

  it("should count several, and do to all of them what it does to one", () => {
    say("label", "Mine");
    say("label2", "Yours");

    const { groups } = useDocumentStore.getState().history.present.state;

    act(() => selectUnits(groups.filter(({ copy }) => copy !== undefined).map(({ id }) => toGroupUnit(id))));

    expect(screen.getByRole("region", { name: "2 copies of Button" })).toBeDefined();
    expect(changes()).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Put back what was changed" }));

    expect(useDocumentStore.getState().history.present.state.textdraws.filter(({ part }) => part === "label").map(({ text }) => text)).toEqual(["Button", "Button"]);
  });
});
