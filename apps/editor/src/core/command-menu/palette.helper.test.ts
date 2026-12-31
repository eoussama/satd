import type { IMenuItem } from "../types/menu.type.ts";

import { act } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { useMenuStore } from "../../state/menu.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { countSteps, findRow, readTextDraw, toRows } from "../../test/menu.ts";
import { follow, GILDED, keepPalettes, makePalette, openPainted } from "../../test/palettes.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { listPaletteItems } from "./palette.helper.ts";
import { toPropertyControls } from "./property.helper.ts";
import { ROOT_PAGE } from "./root.helper.ts";



const BANK = makePalette("bank", { gold: 0xD4AF37FF, mint: 0x5FD3A1FF, dark_red: 0x7A1020FF }, "Bank");

/**
 * @description
 * List what the menu has for what is typed on its first level
 *
 * @param text - What is typed
 * @returns The rows
 */
const search = (text: string): ReadonlyArray<IMenuItem> => toRows(ROOT_PAGE.list(text));

/**
 * @description
 * List what the level of the text color has for what is typed
 *
 * @param text - What is typed
 * @returns The rows under their headings
 */
function listColor(text: string): ReadonlyArray<readonly [title: string | null, rows: ReadonlyArray<IMenuItem>]> {
  const page = findRow(search("Color"), "property:color").open?.();

  return page?.list(text).sections.map(({ rows, title }) => [title, rows] as const) ?? [];
}

describe("palettes in the command menu", () => {
  beforeAll(async () => {
    await PALETTES_PART.load();
  });

  beforeEach(() => {
    vi.useRealTimers();
    openPainted([{ id: "Title", ...GILDED }, { id: "Price" }]);
    keepPalettes(BANK);
    useDocumentStore.getState().select(["Title"]);
  });

  it("should find each color by its name, with its palette beside it, those of the project first", () => {
    expect(listPaletteItems().map(({ place, title, value }) => [title, place, value])).toEqual([
      ["gold", "Los Santos", "0xF2C14EFF"],
      ["ink", "Los Santos", "0x10141FFF"],
      ["gold", "Bank", "0xD4AF37FF"],
      ["mint", "Bank", "0x5FD3A1FF"],
      ["dark_red", "Bank", "0x7A1020FF"],
    ]);
    expect(search("mint")[0]).toMatchObject({ id: "palette:bank:mint", place: "Bank" });
  });

  it("should have a list to look through while there is any, with each palette under its name, and none otherwise", () => {
    const find = (): IMenuItem | undefined => toRows(ROOT_PAGE.list("")).find(({ id }) => id === "list:palettes");

    expect(find()?.open?.().list("").sections.map(({ rows, title }) => [title, rows.length])).toEqual([["Los Santos", 2], ["Bank", 3]]);
    expect(find()?.value).toBe("5");

    openPainted([], []);
    usePaletteStore.setState({ palettes: [] });
    expect(find()).toBeUndefined();
  });

  it("should offer a color that was changed among what was used last", () => {
    useMenuStore.getState().use("palette:bank:mint");

    expect(ROOT_PAGE.list("").sections.find(({ title }) => title === "Used last")?.rows.map(({ title }) => title)).toContain("mint");
  });

  it("should change a color wherever it is used, on the level it opens, as one step", () => {
    const page = findRow(search("gold"), "palette:shop:gold").open?.();

    toRows(page!.list("#00FF00"))[0]?.run?.();

    expect(readTextDraw()).toMatchObject({ color: 0x00FF00FF, named: { color: follow("gold") } });
    expect(usePaletteStore.getState().palettes[0]?.colors[0]?.color).toBe(0x00FF00FF);
    expect(countSteps()).toBe(1);
  });

  it("should show a value on the canvas as it is gone through, and leave no trace of it", () => {
    const [before, page] = [useDocumentStore.getState().history, findRow(search("gold"), "palette:shop:gold").open?.()];
    const row = toRows(page!.list("#00FF00"))[0];
    const putBack = page!.trial!();

    act(() => row?.show?.());
    expect(readTextDraw().color).toBe(0x00FF00FF);
    expect(usePaletteStore.getState().palettes[0]?.colors[0]?.color).toBe(0xF2C14EFF);

    act(putBack);
    expect(readTextDraw().color).toBe(0xF2C14EFF);
    expect(useDocumentStore.getState().history).toBe(before);
  });

  it("should list the palettes first on the level of a color, each under its name, with the one that is followed set", () => {
    const page = findRow(search("Color"), "property:color").open?.();

    expect(listColor("").map(([title]) => title)).toEqual(["Los Santos", "Bank", "In the document", "By name"]);
    expect(page?.chosen?.()).toBe(listColor("")[0]?.[1][0]?.id);
    expect(findRow(search("Color"), "property:color")).toMatchObject({ value: "Los_Santos.gold", swatch: 0xF2C14EFF, isNamed: true });
  });

  it("should have the gold of a palette before the one everybody knows, and what only has it in its name after both", () => {
    const [[, rows] = [null, []]] = listColor("gold");

    expect(rows.map(({ place, title }) => [title, place])).toEqual([["gold", "Los Santos"], ["Set it to 0xFFD700FF", undefined], ["gold", "Bank"]]);
    expect(listColor("red")[0]?.[1].map(({ title }) => title)).toEqual(["Set it to 0xFF0000FF", "dark_red"]);

    useDocumentStore.getState().select(["Price"]);
    listColor("mint")[0]?.[1][0]?.run?.();
    expect(readTextDraw("Price")).toMatchObject({ color: 0x5FD3A1FF, named: { color: { palette: "bank", color: "mint" } } });
    expect(useDocumentStore.getState().history.present.state.palettes.map(({ id }) => id)).toEqual(["shop", "bank"]);
  });

  it("should take the name of a color after the name of what is set, with an alpha of its own", () => {
    useDocumentStore.getState().select(["Price"]);

    const [first, second] = search("color gold");

    expect([first, second].map(row => row?.title)).toEqual(["Color: gold", "Color: 0xFFD700FF"]);
    search("color ink 50%")[0]?.run?.();
    expect(readTextDraw("Price")).toMatchObject({ color: 0x10141F80, named: { color: follow("ink", 0x80) } });
  });

  it("should show a color that would be followed, and put back what is followed", () => {
    const [control] = toPropertyControls().color;
    const before = useDocumentStore.getState().history;
    const page = findRow(search("Color"), "property:color").open?.();
    const putBack = page!.trial!();

    act(() => listColor("mint")[0]?.[1][0]?.show?.());
    expect(readTextDraw().color).toBe(0x5FD3A1FF);
    // What is set is what it was, and so is the order of the palettes, though the project would have both by now.
    expect(control?.read()).toBe(0xF2C14EFF);
    expect(listColor("").map(([title]) => title).slice(0, 2)).toEqual(["Los Santos", "Bank"]);

    act(putBack);
    expect(useDocumentStore.getState().history).toBe(before);
  });

  it("should offer none for what can follow none, and nothing at all while there is no palette", () => {
    expect(findRow(search("background color"), "view:background-color").open?.().list("").sections.map(({ title }) => title)).toEqual(["In the document", "By name"]);

    usePaletteStore.setState({ palettes: [] });
    openPainted([{ id: "Title" }], []);
    expect(listPaletteItems()).toEqual([]);
  });
});
