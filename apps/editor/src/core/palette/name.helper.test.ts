import type { INamedColor } from "@satd/model";

import { printSheet } from "@satd/dsl";
import { createDocument, createTextDraw, getNamedColor } from "@satd/model";
import { describe, expect, it } from "vitest";

import { follow, makePalette, SHOP } from "../../test/palettes.ts";
import { readNamed, writeAlone, writeNamed } from "./name.helper.ts";



const BANK = makePalette("bank", { gold: 0xFFD700FF, mint: 0x5FD3A180 }, "Bank");
const ofBank = (color: string, alpha?: number): INamedColor => ({ ...follow(color, alpha), palette: BANK.id });

describe("the name of a color that follows one of a palette", () => {
  describe("written", () => {
    it("should be that of the color alone, with how opaque it is where it has an alpha of its own", () => {
      expect(writeNamed([SHOP], follow("gold"))).toBe("gold");
      expect([128, 224, 0, 255].map(alpha => writeNamed([SHOP], follow("ink", alpha)))).toEqual(["ink 50%", "ink 88%", "ink 0%", "ink 100%"]);
    });

    it("should have the palette before it where another one has a color of that very name too, or the text a value", () => {
      expect(writeNamed([SHOP, BANK], follow("gold"))).toBe("Los_Santos.gold");
      expect(writeNamed([SHOP, BANK], ofBank("gold", 128))).toBe("Bank.gold 50%");
      expect(writeNamed([SHOP, BANK], ofBank("mint"))).toBe("mint");
      expect(writeNamed([SHOP], follow("gold"), new Set(["$gold", "$row"]))).toBe("Los_Santos.gold");
      expect(writeNamed([SHOP], follow("ink"), new Set(["$gold", "$row"]))).toBe("ink");
    });

    it("should be the name alone where its palette stands beside it", () => {
      expect([writeAlone("gold", {}), writeAlone("gold", { alpha: 128 })]).toEqual(["gold", "gold 50%"]);
    });

    it("should be none where what is followed is not there", () => {
      expect(writeNamed([SHOP], follow("mint"))).toBeNull();
      expect(writeNamed([], follow("gold"))).toBeNull();
    });
  });

  describe("read", () => {
    it("should be found with or without a $, in capitals or not, and with the spaces around it", () => {
      expect(["gold", "$gold", " GOLD ", "Los_Santos.gold", "$los_santos.Gold"].map(text => readNamed(text, [SHOP]))).toEqual(Array.from({ length: 5 }, () => follow("gold")));
    });

    it("should take an alpha of its own in percent, and none where that is what the palette has", () => {
      expect(readNamed("ink 88%", [SHOP])).toEqual(follow("ink", 224));
      expect(readNamed("$ink 0 %", [SHOP])).toEqual(follow("ink", 0));
      expect(readNamed("ink 100%", [SHOP])).toEqual(follow("ink"));
      expect(readNamed("mint 50%", [BANK])).toEqual(ofBank("mint"));
      expect(readNamed("mint 100%", [BANK])).toEqual(ofBank("mint", 255));
    });

    it("should be taken as a text has it too, with an alpha that is counted from 0 to 255", () => {
      expect(readNamed("$ink 224", [SHOP])).toEqual(follow("ink", 224));
      expect(readNamed("$Los_Santos.ink 255", [SHOP])).toEqual(follow("ink"));
      expect(readNamed("$ink 256", [SHOP])).toBeNull();
    });

    it("should be that of the palette the color follows now, or else of the first that has it, unless it says which", () => {
      expect(readNamed("gold", [SHOP, BANK])).toEqual(follow("gold"));
      expect(readNamed("gold", [SHOP, BANK], ofBank("mint"))).toEqual(ofBank("gold"));
      expect(readNamed("ink", [SHOP, BANK], ofBank("mint"))).toEqual(follow("ink"));
      expect(readNamed("Bank.gold", [SHOP, BANK], follow("gold"))).toEqual(ofBank("gold"));
    });

    it("should be none for what is no name of any, or says more than a name", () => {
      expect(["silver", "Bank.gold", "gold 101%", "gold 50", "gold ink", "$", "", "0xF2C14EFF", "gold."].map(text => readNamed(text, [SHOP]))).toEqual(Array.from({ length: 9 }).fill(null));
    });
  });

  it("should be the one the text of the document has, whatever the palettes and their colors are called, and be understood as that", () => {
    const names = ["Shop", "shop", "Los Santos", "los-santos", "24/7", "ميناء", "  ", "Los Santos", "Québec"];
    const palettes = names.map((name, index) => makePalette(`p${index}`, { gold: index, [index % 2 === 0 ? "ink" : "INK"]: index, [`own_${index}`]: index }, name));
    const links = palettes.flatMap(({ colors, id }) => colors.map((color): INamedColor => ({ palette: id, color: color.id })));
    const textdraws = links.map((named, index) => createTextDraw({ id: `t${index}`, name: `t${index}`, color: getNamedColor(palettes, named) ?? 0, named: { color: named } }));
    const written = Array.from(printSheet(createDocument({ name: "", palettes, textdraws })).matchAll(/ color: \$(\S+);/g), ([, name]) => name);

    expect(links.map(named => writeNamed(palettes, named))).toEqual(written);
    expect(written.slice(0, 6)).toEqual(["Shop.gold", "Shop.ink", "own_0", "shop.gold", "shop.INK", "own_1"]);
    expect(written.flatMap(name => [name, `$${name}`]).map(name => readNamed(name ?? "", palettes, links[0]))).toEqual(links.flatMap(named => [named, named]));
  });

  it("should tell two names apart by their capitals where both are there, and take either where only one is", () => {
    const loud = makePalette("loud", { GOLD: 0xFF }, "Loud");

    expect(writeNamed([SHOP, loud], follow("gold"))).toBe("gold");
    expect(readNamed("gold", [SHOP, loud], { palette: "loud", color: "GOLD" })).toEqual(follow("gold"));
    expect(readNamed("Gold", [SHOP, loud], { palette: "loud", color: "GOLD" })).toEqual({ palette: "loud", color: "GOLD" });
    expect(readNamed("LOUD.gold", [SHOP, loud])).toEqual({ palette: "loud", color: "GOLD" });
  });
});
