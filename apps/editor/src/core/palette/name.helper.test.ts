import type { INamedColor } from "@satd/model";

import { describe, expect, it } from "vitest";

import { follow, makePalette, SHOP } from "../../test/palettes.ts";
import { readNamed, toPaletteWords, writeNamed } from "./name.helper.ts";



const BANK = makePalette("bank", { gold: 0xFFD700FF, mint: 0x5FD3A180 }, "Bank");
const ofBank = (color: string, alpha?: number): INamedColor => ({ ...follow(color, alpha), palette: BANK.id });

describe("the name of a color that follows one of a palette", () => {
  describe("written", () => {
    it("should be that of the color alone, with how opaque it is where it has an alpha of its own", () => {
      expect(writeNamed([SHOP], follow("gold"))).toBe("gold");
      expect([128, 224, 0, 255].map(alpha => writeNamed([SHOP], follow("ink", alpha)))).toEqual(["ink 50%", "ink 88%", "ink 0%", "ink 100%"]);
    });

    it("should have the palette before it where another one has a color of that name too, in capitals or not", () => {
      expect(writeNamed([SHOP, BANK], follow("gold"))).toBe("Los_Santos.gold");
      expect(writeNamed([SHOP, BANK], ofBank("gold", 128))).toBe("Bank.gold 50%");
      expect(writeNamed([SHOP, BANK], ofBank("mint"))).toBe("mint");
      expect(writeNamed([SHOP, makePalette("loud", { GOLD: 0xFF })], follow("gold"))).toBe("Los_Santos.gold");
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

  it("should have a word for each palette that can stand before a name, whatever that is called", () => {
    const names = ["Los Santos", "los-santos", "24/7", "ميناء", "  ", "Los Santos", "Québec"];
    const words = toPaletteWords(names.map((name, index) => ({ id: String(index), name })));

    expect([...words.values()]).toEqual(["Los_Santos", "los_santos_2", "_24_7", "palette", "palette_2", "Los_Santos_3", "Quebec"]);
  });
});
