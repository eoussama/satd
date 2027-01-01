import type { ISheetSuggestion } from "../types/sheet.type.ts";

import { describe, expect, it } from "vitest";

import { makePalette } from "../../test/palettes.ts";
import { readSheet } from "./reading.helper.ts";
import { suggest } from "./suggest.helper.ts";



const KNOWLEDGE = { sprites: ["LD_BEAT:chit", "hud:fist"], models: [{ id: 411, name: "Infernus" }], palettes: [makePalette("p1", { gold: 5, mint: 0x5FD3A1FF }, "Los Santos")] };

/**
 * @description
 * Tell what a text can go on with where a bar stands in it
 *
 * @param text - The text, with a bar for the caret
 * @param isAsked - Whether the user asked for it, which only typing is unless given
 * @param isPrefab - Whether it is the text of a prefab, which it is not unless given
 * @returns What it can go on with, or null, and what is typed of it already
 */
function ask(text: string, isAsked: boolean = false, isPrefab: boolean = false): { options: ReadonlyArray<ISheetSuggestion>; labels: ReadonlyArray<string>; typed: string } | null {
  const offset = text.indexOf("|");
  const source = text.replace("|", "");
  const found = suggest(readSheet(source), source, offset, isAsked, { ...KNOWLEDGE, isPrefab });

  return found === null ? null : { options: found.options, labels: found.options.map(option => option.label), typed: source.slice(found.from, offset) };
}

describe("what the text can go on with", () => {
  describe("in a rule", () => {
    it("should be the properties it does not have yet, each with its colon and the caret where the value goes", () => {
      const found = ask("a {\n  shadow: 1;\n  col|\n}");

      expect(found?.typed).toBe("col");
      expect(found?.labels).toContain("color");
      expect(found?.labels).not.toContain("shadow");
      expect(found?.labels).not.toContain("origin");
      expect(found?.options.find(option => option.label === "color")).toMatchObject({ insert: "color: ;", back: 1, detail: "#RRGGBBAA or a name" });
      expect(found?.options.find(option => option.label === "text")).toMatchObject({ insert: "text: \"\";", back: 2 });
    });

    it("should leave the value there is when a property is typed over", () => {
      expect(ask("a { col|: red; }")?.options.find(option => option.label === "color")?.insert).toBeUndefined();
    });

    it("should be the same in the middle of a line", () => {
      expect(ask("a { shadow: 1; out| }")?.labels).toContain("outline");
    });
  });

  describe("in a group and outside of every block", () => {
    it("should be what a group can have, and another group", () => {
      const { labels = [] } = ask("@group {\n  o|\n  a { }\n}") ?? {};

      expect(labels).toContain("origin");
      expect(labels).toContain("@group");
      expect(labels).not.toContain("position");
      expect(ask("@group { origin: 1 1;\n  @|\n}")?.labels).not.toContain("origin");
    });

    it("should be a group, the name of the document and a palette", () => {
      expect(ask("@|")?.labels).toEqual(["@group", "@name", "@palette"]);
      expect(ask("@pal|")?.options.at(-1)).toMatchObject({ insert: "@palette \"\" {\n}", back: 5 });
    });

    it("should be the settings besides in the text of a prefab, and nothing between their braces", () => {
      expect(ask("@|", false, true)?.labels).toEqual(["@group", "@name", "@palette", "@settings"]);
      expect(ask("@set|", false, true)?.options.at(-1)).toMatchObject({ insert: "@settings {\n}", back: 2 });
      expect(ask("@settings {\n  a|\n}", false, true)).toBeNull();
    });
  });

  describe("after a colon", () => {
    it("should be the words the property takes, as soon as the blank after the colon is typed", () => {
      expect(ask("a { alignment: | }")?.labels).toEqual(["left", "center", "right"]);
      expect(ask("a { use-box: t| }")).toMatchObject({ labels: ["true", "false"], typed: "t" });
      expect(ask("a { scope: | }")?.labels).toEqual(["global", "player"]);
      expect(ask("a { font: | }")?.options[3]).toEqual({ label: "3", detail: "Pricedown" });
    });

    it("should be the named values that hold what it takes, and then the names of colors", () => {
      const found = ask("$gold: #F2C14E; $row: 18; $side: left; $bad: ;\na { color: | }");

      expect(found?.options[0]).toEqual({ label: "$gold", detail: "#F2C14EFF", color: 0xF2C14EFF });
      expect(found?.options[3]).toEqual({ label: "aliceblue", color: 0xF0F8FFFF });
      expect(ask("$gold: gold; $row: 18;\na { shadow: $| }")).toMatchObject({ labels: ["$row"], typed: "$" });
      expect(ask("$side: left;\na { alignment: | }")?.labels).toContain("$side");
    });

    it("should be the settings of a prefab that are what it takes, before the named values, and for what is ready-made by what each is set to", () => {
      const settings = "@settings { $accent: #F2C14E; $name: \"Pistol\"; $stock: 80 0 100; $bad: ; }\n$accent: 1; $row: 18;\n";

      expect(ask(`${settings}a { color: $| }`)?.options[0]).toEqual({ label: "$accent", detail: "#F2C14EFF", color: 0xF2C14EFF });
      expect(ask(`${settings}a { text: $| }`)?.labels).toEqual(["$name"]);
      expect(ask(`${settings}a { shadow: $| }`)?.labels).toEqual(["$stock", "$row"]);
      expect(ask(`${settings}@group b { piece-settings: "full" $| }`)?.options).toEqual([{ label: "$stock", detail: "Stock" }]);
      expect(ask(`${settings}@group b { piece-settings: "color" $| }`)?.labels[0]).toBe("$accent");
      expect(ask("@group b { piece-settings: \"full\" $| }")).toBeNull();
      expect(ask("@palette Shop { $gold: red; }\n@settings { $gold: blue; }\na { color: $| }")?.labels.slice(0, 2)).toEqual(["$gold", "$Shop.gold"]);
    });

    it("should be the colors of the palettes for a color, each as it is written there with its palette beside it, and then those of the browser", () => {
      const found = ask("$ink: 1;\n@palette Shop { $gold: red; $ink: #111; $bad: #12; }\n@palette Bank { $gold: blue; }\na { color: $| }");

      expect(found?.options.slice(0, 5)).toEqual([
        { label: "$Shop.gold", detail: "Shop", color: 0xFF0000FF },
        { label: "$Shop.ink", detail: "Shop", color: 0x111111FF },
        { label: "$Bank.gold", detail: "Bank", color: 0x0000FFFF },
        { label: "$Los_Santos.gold", detail: "Los Santos", color: 5, palette: KNOWLEDGE.palettes[0] },
        { label: "$mint", detail: "Los Santos", color: 0x5FD3A1FF, palette: KNOWLEDGE.palettes[0] },
      ]);
      expect(ask("@palette Shop { $gold: red; }\na { color: $Shop.g| }")).toMatchObject({ typed: "$Shop.g" });
      expect(ask("@palette Shop { $gold: red; }\na { shadow: $| }")?.labels).toEqual([]);
      expect(ask("@palette Shop { $gold: red; }\n$t: $|")?.labels).toContain("$gold");
    });

    it("should be the same behind the name of a color something ready-made is set to, and nothing behind any other", () => {
      const lead = "@palette Shop {\n  $ink: #111;\n}\n@group Buy {\n  piece-settings: ";

      expect(ask(`${lead}"corner" 6 "color" $|`)?.labels.slice(0, 3)).toEqual(["$ink", "$gold", "$mint"]);
      expect(ask(`${lead}"color" $ink 5 "text-color" |`)?.labels[0]).toBe("$ink");
      expect([`"corner" |`, `"color" $ink |`, `|`, `"col|`].map(typed => ask(`${lead}${typed}`, true))).toEqual([null, null, null, null]);
    });

    it("should be colors in a palette, and nothing where a color is named", () => {
      expect(ask("$base: red;\n@palette Shop {\n  $gold: g|\n}")?.labels).toContain("gold");
      expect(ask("$base: red;\n@palette Shop {\n  $gold: $|\n}")?.labels).toContain("$base");
      expect(ask("@palette Shop {\n  $g|\n}")).toBeNull();
      expect(ask("@palette Shop {\n  |\n}", true)).toBeNull();
      expect(ask("@palette Shop {\n}\n|", true)?.labels).toContain("@group");
    });

    it("should be the models by their names, which are written as their numbers", () => {
      expect(ask("a { preview-model: Inf| }")?.options).toEqual([{ label: "Infernus", insert: "411", detail: "411" }]);
    });

    it("should be the colors of vehicles by their numbers when they are asked for, for each of the two", () => {
      expect(ask("a { preview-vehicle-colors: | }")?.options[1]?.color).toBeDefined();
      expect(ask("a { preview-vehicle-colors: 3 | }")).not.toBeNull();
      expect(ask("a { preview-vehicle-colors: 3 1 | }")).toBeNull();
    });

    it("should be the textures of the game in the text of a sprite, and nothing in any other text", () => {
      expect(ask("a { font: 4; text: \"LD_|\"; }")).toMatchObject({ labels: ["LD_BEAT:chit", "hud:fist"], typed: "LD_" });
      expect(ask("a { font: 4; text: \"|\"; }")?.typed).toBe("");
      expect(ask("a { text: \"LD_|\"; }")).toBeNull();
      // Its id and which part of a prefab it is are texts as well, and name no texture.
      expect(["id", "part", "own"].map(property => ask(`a { font: 4; ${property}: "c|"; }`, true))).toEqual([null, null, null]);
    });

    it("should be colors and other names for a named value, once something of it is typed", () => {
      expect(ask("$a: 1;\n$b: g|")?.labels).toContain("gold");
      expect(ask("$a: 1;\n$b: $|")?.labels).toContain("$a");
      expect(ask("$b: $|")?.labels).not.toContain("$b");
      expect(ask("$b: |")).toBeNull();
    });
  });

  it("should be nothing where numbers and digits are typed, in a comment, and on an empty line unless it is asked for", () => {
    expect(ask("a { position: 3| }", true)).toBeNull();
    expect(ask("a { color: #F| }", true)).toBeNull();
    expect(ask("a { // col|\n}", true)).toBeNull();
    expect(ask("a {\n  |\n}")).toBeNull();
    expect(ask("a {\n  |\n}", true)?.labels).toContain("position");
    expect(ask("|", true)?.labels).toEqual(["@group", "@name", "@palette"]);
    expect(ask("a { colour: | }", true)).toBeNull();
    expect(ask("a { color red| }", true)).toBeNull();
  });
});
