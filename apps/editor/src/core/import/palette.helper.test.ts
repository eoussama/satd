import { MAX_PALETTE_COLORS } from "@satd/model";
import { describe, expect, it } from "vitest";

import { makePalette } from "../../test/palettes.ts";
import { toImportedColors, withReadColors } from "./palette.helper.ts";
import { readScript } from "./reading.helper.ts";



const SCRIPT = readScript(`#define COLOR_GOLD 0xF2C14EFF
#define COLOR_UNUSED 1
const PANEL = 0x10141FFF;
a = TextDrawCreate(1.0, 2.0, "a");
TextDrawColor(a, COLOR_GOLD);
TextDrawBoxColor(a, (PANEL & 0xFFFFFF00) | 0xE0);
b = TextDrawCreate(1.0, 2.0, "b");
TextDrawColor(b, 0xF2C14EFF);`);

describe("the colors a script has a name for", () => {
  it("should be a palette called what the file is, which the colors that are given by a name follow", () => {
    const { palettes: [palette], textdraws } = toImportedColors(SCRIPT, "shop", []);

    expect(palette).toEqual({ id: expect.stringMatching(/^[\da-f]{12}$/), name: "shop", colors: [{ id: "COLOR_GOLD", name: "COLOR_GOLD", color: 0xF2C14EFF }, { id: "PANEL", name: "PANEL", color: 0x10141FFF }] });
    expect(textdraws[0]).toEqual({ ...SCRIPT.textdraws[0]?.textdraw, named: { color: { palette: palette?.id, color: "COLOR_GOLD" }, boxColor: { palette: palette?.id, color: "PANEL", alpha: 0xE0 } } });
    expect(textdraws[1]).toBe(SCRIPT.textdraws[1]?.textdraw);
  });

  it("should be called Script where there is no file, and get a number where another palette is called the same", () => {
    const name = (file: string, ...known: ReadonlyArray<string>): string | undefined => toImportedColors(SCRIPT, file, known.map(other => makePalette(other, {}))).palettes[0]?.name;

    expect(name("")).toBe("Script");
    expect(name("  ")).toBe("Script");
    expect(name("shop", "shop", "shop 2")).toBe("shop 3");
  });

  it("should be the palette that is there already where that has the very same, under the ids that has", () => {
    const first = { ...makePalette("p1", { COLOR_GOLD: 0xF2C14EFF, PANEL: 0x10141FFF }, "shop"), colors: [{ id: "x", name: "COLOR_GOLD", color: 0xF2C14EFF }, { id: "y", name: "PANEL", color: 0x10141FFF }] };
    const { palettes, textdraws } = toImportedColors(SCRIPT, "shop", [first]);

    expect(palettes[0]).toBe(first);
    expect(textdraws[0]?.named).toEqual({ color: { palette: "p1", color: "x" }, boxColor: { palette: "p1", color: "y", alpha: 0xE0 } });
    expect(toImportedColors(SCRIPT, "shop", [{ ...first, colors: first.colors.slice(1) }]).palettes[0]?.name).toBe("shop 2");
  });

  it("should be none for a script that has a name for none", () => {
    const plain = readScript("a = TextDrawCreate(1.0, 2.0, \"a\");");

    expect(toImportedColors(plain, "shop", [])).toEqual({ palettes: [], textdraws: [plain.textdraws[0]?.textdraw], links: new Map() });
  });

  it("should be remembered of a TextDraw whose arguments go by them where they are computed, and of no other", () => {
    const { textdraws } = readScript("#define COLOR_GOLD 0xF2C14EFF\n#define COLOR_INK 1\na = TextDrawCreate(1.0, 2.0, \"a\");\nTextDrawColor(a, Fade(COLOR_GOLD, STEPS));\nTextDrawBoxColor(a, COLOR_INK);\nb = TextDrawCreate(X, 2.0, \"b\");");
    const link = { palette: "shop", color: "gold" };
    const [first, second] = textdraws.map(({ read }) => withReadColors(read, new Map([["COLOR_GOLD", link], ["COLOR_INK", { palette: "shop", color: "ink" }]])));

    expect(first).toEqual({ ...textdraws[0]?.read, colors: { COLOR_GOLD: link } });
    expect(second).toBe(textdraws[1]?.read);
  });

  it("should leave free what is one too many for a palette", () => {
    const count = MAX_PALETTE_COLORS + 2;
    const { palettes: [palette], textdraws } = toImportedColors(readScript(Array.from({ length: count }, (_, index) => `#define COLOR_A${index} ${index}\nt${index} = TextDrawCreate(1.0, 2.0, "a");\nTextDrawColor(t${index}, COLOR_A${index});\n`).join("")), "", []);

    expect(palette?.colors).toHaveLength(MAX_PALETTE_COLORS);
    expect(textdraws.filter(({ named }) => named === undefined).map(({ color }) => color)).toEqual([MAX_PALETTE_COLORS, MAX_PALETTE_COLORS + 1]);
  });
});
