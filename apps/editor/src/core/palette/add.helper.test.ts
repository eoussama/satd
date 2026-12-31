import type { IPalette } from "@satd/model";

import { undoLabel } from "@satd/history";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { follow, GILDED, makePalette, openPainted, SHOP } from "../../test/palettes.ts";
import { COLOR_FIELDS } from "../consts/fields.const.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { EAway } from "../enums/away.enum.ts";
import { addColor, checkColorName, giveColorName } from "./add.helper.ts";
import { toFieldFollowing } from "./field.helper.ts";



/**
 * @description
 * Read the palettes of the browser
 *
 * @returns Each by its name, with the names and the ids of its colors
 */
const readShared = (): unknown => usePaletteStore.getState().palettes.map(({ colors, name }) => [name, ...colors.map(color => `${color.name} ${color.id}`)]);

/**
 * @description
 * Read the only TextDraw of the document
 *
 * @returns The TextDraw
 */
function readTitle(): unknown {
  const [title] = useDocumentStore.getState().history.present.state.textdraws;

  return [title?.color, title?.named?.color ?? null];
}

/**
 * @description
 * Tell what the last step is called, and how many there are
 *
 * @returns The two
 */
const readSteps = (): unknown => [undoLabel(useDocumentStore.getState().history), useDocumentStore.getState().history.past.length];

/**
 * @description
 * What the color of the selected TextDraw has to do with palettes
 *
 * @returns It
 */
const following = (): ReturnType<typeof toFieldFollowing> => toFieldFollowing(useDocumentStore.getState().history.present.state.textdraws, COLOR_FIELDS.color);

describe("a color that goes into a palette", () => {
  beforeAll(async () => {
    await PALETTES_PART.load();
  });

  beforeEach(() => {
    openPainted([{ id: "Title", color: 0x5FD3A1FF }]);
    useDocumentStore.getState().select(["Title"]);
  });

  it("should be followed from the start by what it is of, and be one step with the name it is given right after that", () => {
    const fresh = addColor(SHOP, 0x5FD3A1FF, following())!;

    expect(fresh).toMatchObject({ palette: "shop", color: "green" });
    expect(readShared()).toEqual([["Los Santos", "gold gold", "ink ink", "green green"]]);
    expect(readTitle()).toEqual([0x5FD3A1FF, follow("green")]);
    expect(readSteps()).toEqual(["Add color", 1]);

    giveColorName(SHOP, "green", "Mint frais", fresh);

    expect(readShared()).toEqual([["Los Santos", "gold gold", "ink ink", "Mint_frais green"]]);
    expect(readTitle()).toEqual([0x5FD3A1FF, follow("green")]);
    expect(readSteps()).toEqual(["Add color", 1]);

    useDocumentStore.getState().undo();
    expect(readTitle()).toEqual([0x5FD3A1FF, null]);
    expect(useDocumentStore.getState().history.present.state.palettes[0]).toEqual(SHOP);
  });

  it("should have its name be a step of its own once something else was done, and later", () => {
    const fresh = addColor(SHOP, 0x5FD3A1FF, following())!;

    useDocumentStore.getState().change("Move", document => ({ ...document, name: "Bank" }));
    giveColorName(SHOP, "green", "mint", fresh);
    expect(readSteps()).toEqual(["Rename green", 3]);

    giveColorName(SHOP, "gold", "amber");
    expect(readSteps()).toEqual(["Rename gold", 4]);
    expect(readShared()).toEqual([["Los Santos", "amber gold", "ink ink", "mint green"]]);
  });

  it("should go into the first palette there is where there is none, which has a number behind its name once there is one of that name", () => {
    localStorage.clear();
    openPainted([{ id: "Title", color: 0x5FD3A1FF }], []);
    usePaletteStore.setState({ palettes: [] });
    useDocumentStore.getState().select(["Title"]);

    const fresh = addColor(null, 0x5FD3A1FF, following())!;

    expect(readShared()).toEqual([["Palette 1", "green green"]]);
    expect(readTitle()).toEqual([0x5FD3A1FF, { palette: fresh.palette, color: "green" }]);
    expect(readSteps()).toEqual(["Add color", 1]);

    addColor(null, 0xFFFFFFFF);
    expect(readShared()).toEqual([["Palette 1", "green green"], ["Palette 2", "white white"]]);
  });

  it("should have a name and an id no other has, in a palette in which one was renamed", () => {
    const palette: IPalette = { ...SHOP, colors: [{ id: "white", name: "Paper", color: 0xE1E1E1FF }, { id: "gold", name: "WHITE", color: 0xFFFFFFFF }] };

    openPainted([], [palette]);
    expect(addColor(palette, 0xFFFFFF80)).toMatchObject({ color: "white_2" });
    expect(addColor(usePaletteStore.getState().palettes[0]!, 0xFFFFFF40)).toMatchObject({ color: "white_3" });
  });

  it("should be none in a palette that is full, and in a project that another window has", () => {
    const full = makePalette("full", Object.fromEntries(Array.from({ length: 256 }, (_, index) => [`c${index}`, index])));

    openPainted([{ id: "Title", ...GILDED }], [SHOP, full]);
    expect(addColor(full, 0xFFFFFFFF, following())).toBeNull();
    expect(readSteps()).toEqual([null, 0]);

    useProjectStore.setState({ away: EAway.ELSEWHERE });
    expect(addColor(SHOP, 0xFFFFFFFF)).toBeNull();
  });

  it("should say what keeps it from being called something, as it is typed", () => {
    const rule = "A name has letters, digits and _, starts with a letter or _, and is 31 characters long at most.";

    expect(["amber", "Or foncé", "gold", " GOLD "].map(text => checkColorName(SHOP, "gold", text))).toEqual([null, null, null, null]);
    expect(["ink", "INK"].map(text => checkColorName(SHOP, "gold", text))).toEqual(["The name ink is taken in Los Santos.", "The name INK is taken in Los Santos."]);
    expect(["", "24", "a.b", "x".repeat(32)].map(text => checkColorName(SHOP, "gold", text))).toEqual([rule, rule, rule, rule]);
  });
});
