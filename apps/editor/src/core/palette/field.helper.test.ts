import type { ITextDraw } from "@satd/model";

import { undoLabel } from "@satd/history";
import { EFont } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { follow, GILDED, openPainted } from "../../test/palettes.ts";
import { COLOR_FIELDS, KIND_COLOR_FIELDS } from "../consts/fields.const.ts";
import { getSharedNamed, toFieldFollowing } from "./field.helper.ts";



const INKED = { color: 0x10141F80, named: { color: follow("ink", 128) } };

/**
 * @description
 * Read the color of each TextDraw of the document, and what it follows
 *
 * @returns The two of each, by its id
 */
const read = (): unknown => useDocumentStore.getState().history.present.state.textdraws.map(({ color, id, named }) => [id, color, named?.color ?? null]);

/**
 * @description
 * Read the TextDraws of the document
 *
 * @returns The TextDraws
 */
const all = (): ReadonlyArray<ITextDraw> => useDocumentStore.getState().history.present.state.textdraws;

describe("what the field of a color has to do with palettes", () => {
  beforeEach(() => {
    openPainted([{ id: "Title", ...GILDED }, { id: "Price", ...GILDED }, { id: "Note", color: 0xF2C14EFF }, { id: "Logo", font: EFont.SPRITE, ...INKED }]);
  });

  it("should be what all of them follow, with the same alpha, of those the color is one of", () => {
    const [title, price, note, logo] = all() as [ITextDraw, ITextDraw, ITextDraw, ITextDraw];

    expect(getSharedNamed([title, price], COLOR_FIELDS.color)).toEqual(follow("gold"));
    expect(getSharedNamed([title, note], COLOR_FIELDS.color)).toBeNull();
    expect(getSharedNamed([title, logo], COLOR_FIELDS.color)).toBeNull();
    expect(getSharedNamed([note], COLOR_FIELDS.color)).toBeNull();
    expect(getSharedNamed([{ ...title, named: { color: follow("gold", 9) } }, price], COLOR_FIELDS.color)).toBeNull();
    // The tint of a picture is no color of the texts beside it.
    expect(getSharedNamed([title, price, logo], KIND_COLOR_FIELDS.text)).toEqual(follow("gold"));
    expect(getSharedNamed([title, price, logo], KIND_COLOR_FIELDS.sprite)).toEqual(follow("ink", 128));
  });

  it("should have those that are selected and have the color follow another one, as one step that is called as any change of it", () => {
    useDocumentStore.getState().select(["Title", "Note", "Logo"]);
    toFieldFollowing(all().filter(({ id }) => id !== "Price"), KIND_COLOR_FIELDS.text).follow(follow("ink"));

    expect(read()).toEqual([["Title", 0x10141FFF, follow("ink")], ["Price", 0xF2C14EFF, follow("gold")], ["Note", 0x10141FFF, follow("ink")], ["Logo", 0x10141F80, follow("ink", 128)]]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Change color");

    useDocumentStore.getState().undo();
    expect(useDocumentStore.getState().history.past).toEqual([]);
  });

  it("should let go of it and keep the color, as a step under a name of its own", () => {
    useDocumentStore.getState().select(["Title"]);
    toFieldFollowing(all().slice(0, 1), COLOR_FIELDS.color).follow(null, "Let go of gold");

    expect(read()).toEqual([["Title", 0xF2C14EFF, null], ["Price", 0xF2C14EFF, follow("gold")], ["Note", 0xF2C14EFF, null], ["Logo", 0x10141F80, follow("ink", 128)]]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Let go of gold");
  });

  it("should hand what has them follow a color that is only being made to the step that makes it", () => {
    useDocumentStore.getState().select(["Note"]);

    let made: ReadonlyArray<ITextDraw> = [];

    toFieldFollowing(all().slice(2, 3), COLOR_FIELDS.color).followNew(follow("mint"), (update) => {
      made = update?.(useDocumentStore.getState().history.present.state).textdraws ?? [];
    });

    expect(made.map(({ named }) => named?.color ?? null)).toEqual([follow("gold"), follow("gold"), follow("mint"), follow("ink", 128)]);
    expect(useDocumentStore.getState().history.past).toEqual([]);
  });
});
