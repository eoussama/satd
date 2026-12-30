import type { IMenuItem } from "../types/menu.type.ts";

import { describe, expect, it } from "vitest";

import { toRows } from "../../test/menu.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { toSearch } from "./match.helper.ts";
import { filterSections, findNearest, groupBy, scoreItems, sortItems } from "./search.helper.ts";



/**
 * @description
 * Make an item of the menu
 *
 * @param title - What it is called, which is its id too
 * @param change - What else it has
 * @returns The item
 */
function item(title: string, change: Partial<IMenuItem> = {}): IMenuItem {
  return { id: title, title, group: EMenuGroup.COMMANDS, ...change };
}

/**
 * @description
 * List the titles a level lists for what is typed
 *
 * @param items - What the level has
 * @param text - What is typed
 * @returns The titles, in order
 */
function titles(items: ReadonlyArray<IMenuItem>, text: string): ReadonlyArray<string> {
  return toRows(filterSections([{ title: null, rows: items }], text)).map(row => row.title);
}

describe("the search of the command menu", () => {
  it("should list everything under its headings while nothing is typed, but for a heading with nothing under it", () => {
    const sections = [{ title: "One", rows: [item("a")] }, { title: "None", rows: [] }];

    expect(filterSections(sections, " ")).toEqual({ sections: [sections[0]], note: null });
  });

  it("should list what answers, the best first, and with no heading between them", () => {
    const listing = filterSections([{ title: "One", rows: [item("Snap to the grid"), item("Zoom")] }, { title: "Two", rows: [item("Grid")] }], "grid");

    expect(listing.sections).toHaveLength(1);
    expect(listing.sections[0]?.title).toBeNull();
    expect(toRows(listing).map(row => row.title)).toEqual(["Grid", "Snap to the grid"]);
  });

  it("should keep what answers as well in the order it was in, so that the same letters give the same list", () => {
    const items = ["Left one", "Left two", "Left six"].map(title => item(title));

    expect(titles(items, "left")).toEqual(["Left one", "Left two", "Left six"]);
    expect(titles(items, "left")).toEqual(titles(items, "left"));
  });

  it("should put what cannot be done after what can, unless it is all there is", () => {
    const items = [item("Grid", { problem: "Not now" }), item("Snap to the grid")];

    expect(titles(items, "grid")).toEqual(["Snap to the grid", "Grid"]);
    expect(titles(items.slice(0, 1), "grid")).toEqual(["Grid"]);
  });

  it("should put what cannot be done first where all words of its name were typed, for Enter not to do something else", () => {
    const items = [item("Close projects to the right"), item("Close project", { problem: "It is pinned", words: "close tab, shut" })];

    expect(titles(items, "close project")).toEqual(["Close project", "Close projects to the right"]);
    expect(titles(items, "close tab")[0]).toBe("Close project");
    expect(titles(items, "close")).toEqual(["Close projects to the right", "Close project"]);
  });

  it("should search a value by its own name, and not by the name of what it is a value of", () => {
    const items = [item("Background"), item("Background: Black", { sought: "Black" })];

    expect(titles(items, "background")).toEqual(["Background"]);
    expect(titles(items, "black")).toEqual(["Background: Black"]);
  });

  it("should count what people look for more", () => {
    expect(titles([item("Grid one"), item("Grid two", { weight: 5 })], "grid")).toEqual(["Grid two", "Grid one"]);
  });

  it("should say that nothing answers, and offer what comes nearest", () => {
    const listing = filterSections([{ title: null, rows: [item("Shadow"), item("Zoom to fit")] }], "shdaowwy");

    expect(listing).toMatchObject({ note: "Nothing is called “shdaowwy”. The nearest:", isNear: true });
    expect(toRows(listing).map(row => row.title)).toEqual(["Shadow"]);
  });

  it("should offer nothing where nothing comes near", () => {
    expect(filterSections([{ title: null, rows: [item("Shadow")] }], "qqqq")).toEqual({ sections: [], note: "Nothing is called “qqqq”.", isNear: true });
    expect(findNearest([item("Shadow")], toSearch("qqqq"))).toEqual([]);
  });

  it("should look for a slip of a finger among thousands only when nothing answers to the letter", () => {
    const items = [...Array.from({ length: 4000 }, (_, index) => item(`Tree ${index}`)), item("Three trees"), item("Outline")];

    expect(titles(items, "three")).toEqual(["Three trees"]);
    expect(titles(items, "outkine")).toEqual(["Outline"]);
  });

  it("should give how well each answers, and put them in order", () => {
    const found = scoreItems([item("Snap to the grid"), item("Grid"), item("Zoom")], toSearch("grid"), false);

    expect(found.map(({ item: { title } }) => title)).toEqual(["Snap to the grid", "Grid"]);
    expect(sortItems(found).map(({ item: { title } }) => title)).toEqual(["Grid", "Snap to the grid"]);
  });

  it("should put things together by a key, in the order they are met in", () => {
    expect(Array.from(groupBy([3, 1, 4, 1, 5], number => number % 2 === 0))).toEqual([[false, [3, 1, 1, 5]], [true, [4]]]);
  });
});
