import type { TNullable } from "@eoussama/core";
import type { INamedColor, IPalette, ITextDraw } from "@satd/model";

import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { follow, GILDED, makePalette, SHOP } from "../../test/palettes.ts";
import { DEFAULT_EXPORT_SETTINGS } from "../consts/export.const.ts";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { writeSelectCall } from "./select.helper.ts";



const TITLE = createTextDraw({ id: "title", name: "Title", ...GILDED });
const SCREEN = [TITLE];
const NAMED_SETTINGS = { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_EXPORT_SETTINGS.pawn, paletteColors: EPaletteColors.NAMES } };

/**
 * @description
 * Write the line for a project whose code has the colors of palettes by their names
 *
 * @param named - What the hover color follows, or null for none
 * @param textdraws - What is on the screen, a golden title unless given
 * @param palettes - The palettes of the project, that of the tests unless given
 * @returns The line
 */
function select(named: TNullable<INamedColor>, textdraws: ReadonlyArray<ITextDraw> = SCREEN, palettes: ReadonlyArray<IPalette> = [SHOP]): string {
  return writeSelectCall({ hoverColor: 0xF2C14EFF, hoverNamed: named }, { groups: [], palettes, textdraws }, NAMED_SETTINGS);
}

describe("the line that starts the selection", () => {
  it("should have the color as a script writes one, alpha included", () => {
    const write = (hoverColor: number, hoverNamed: TNullable<INamedColor> = null): string => writeSelectCall({ hoverColor, hoverNamed }, { groups: [], palettes: [SHOP], textdraws: [TITLE] }, DEFAULT_EXPORT_SETTINGS);

    expect(write(0xFFD166FF)).toBe("SelectTextDraw(playerid, 0xFFD166FF);");
    expect(write(0x00000080)).toBe("SelectTextDraw(playerid, 0x00000080);");
    // The code has values in it, whatever follows a palette.
    expect(write(0xF2C14EFF, follow("gold"))).toBe("SelectTextDraw(playerid, 0xF2C14EFF);");
  });

  it("should have the name the code has for a color of a palette, with the alpha of its own put into it", () => {
    expect(select(follow("gold"))).toBe("SelectTextDraw(playerid, TD_COLOR_GOLD);");
    expect(select(follow("gold", 128))).toBe("SelectTextDraw(playerid, (TD_COLOR_GOLD & 0xFFFFFF00) | 0x80);");
    expect(select(null)).toBe("SelectTextDraw(playerid, 0xF2C14EFF);");
  });

  it("should have the very name of the code where that is another than the color would have by itself", () => {
    const bank = makePalette("bank", { gold: 0xFFD700FF }, "Bank");
    const sum = createTextDraw({ id: "sum", name: "Sum", color: 0xFFD700FF, named: { color: { palette: "bank", color: "gold" } } });

    expect(select(follow("gold"), [TITLE, createTextDraw({ id: "taken", name: "TD_COLOR_GOLD" })])).toBe("SelectTextDraw(playerid, TD_COLOR_GOLD_2);");
    expect(select(follow("gold"), [TITLE, sum], [SHOP, bank])).toBe("SelectTextDraw(playerid, TD_COLOR_LOS_SANTOS_GOLD);");
    expect(select(follow("gold"), [TITLE], [SHOP, bank])).toBe("SelectTextDraw(playerid, TD_COLOR_GOLD);");
  });

  it("should have the new name once the color is called otherwise, which is another one of no TextDraw", () => {
    expect(select(follow("gold"))).toBe("SelectTextDraw(playerid, TD_COLOR_GOLD);");
    expect(select(follow("gold"), SCREEN, [{ ...SHOP, colors: SHOP.colors.map(color => color.id === "gold" ? { ...color, name: "amber" } : color) }])).toBe("SelectTextDraw(playerid, TD_COLOR_AMBER);");
  });

  it("should have the number where the code does not define the color, so that it compiles", () => {
    expect(select(follow("ink"))).toBe("SelectTextDraw(playerid, 0xF2C14EFF);");
    expect(select(follow("gold"), [])).toBe("SelectTextDraw(playerid, 0xF2C14EFF);");
  });
});
