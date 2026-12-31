import type { TTextDrawInit } from "@satd/model";

import { EFont } from "@satd/model";
import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { selectUnits, toGroupUnit, toTextDrawUnit } from "../../../core/group/unit.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { editNest } from "../../../test/groups.ts";
import { renderSelected } from "../../../test/selection.tsx";
import SelectionHead from "./SelectionHead.tsx";



/**
 * @description
 * List the ids of the TextDraws of the document
 *
 * @returns The ids, in the order of the document
 */
function ids(): ReadonlyArray<string> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id);
}

describe("the head of the properties", () => {
  it.each<[string, Partial<TTextDrawInit>, string]>([
    ["text", { font: EFont.MENU }, "Text"],
    ["box", { font: EFont.SUBTITLES, text: "_", useBox: true }, "Box"],
    ["sprite", { font: EFont.SPRITE, text: "hud:radardisc" }, "Sprite"],
    ["preview", { font: EFont.PREVIEW }, "Model preview"],
  ])("should have the icon of a %s, whose kind it says to a screen reader, and its name to type in", (kind, init, title) => {
    renderSelected(SelectionHead, { id: "speedo", ...init });

    expect(document.querySelector("[data-kind]")?.getAttribute("data-kind")).toBe(kind);
    expect(screen.getByText(title).classList.contains("sr-only")).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toBe("speedo");
  });

  it("should say how many are selected in place of a name, since a name is given to one", () => {
    renderSelected(SelectionHead, { id: "a" }, { id: "b" });

    expect(screen.getByText("2 selected")).toBeDefined();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(document.querySelector("[data-kind]")).toBeNull();
  });

  it("should have the icon of a group and its name to type in, and count one among several as one", () => {
    editNest("a", { Card: ["b", "c"] });
    renderSelected(SelectionHead);
    act(() => selectUnits([toGroupUnit("Card")]));

    expect(screen.getByText("Group").classList.contains("sr-only")).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toBe("Card");

    act(() => selectUnits([toGroupUnit("Card"), toTextDrawUnit("a")]));

    expect(screen.getByText("2 selected")).toBeDefined();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("should duplicate and delete what is selected from its buttons, with the one that repeats it in a grid between them", () => {
    renderSelected(SelectionHead, { id: "a" });

    expect(screen.getAllByRole("button").map(button => button.getAttribute("aria-label"))).toEqual(["Duplicate", "Repeat in a grid", "Delete"]);

    fireEvent.click(screen.getByRole("button", { name: "Duplicate" }));

    expect(ids()).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(ids()).toEqual(["a"]);
  });
});
