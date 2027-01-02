import type { ITemplate } from "../src/index.ts";

import { parseSheet, printSheet } from "@satd/dsl";
import { EScope, validateDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import * as template from "../src/index.ts";



const { ACCENT, readTemplate, TEMPLATES } = template;



/**
 * @description
 * The longest name a variable can have in Pawn
 */
const NAME_MAX = 31;

describe("the package", () => {
  it("should export the templates and what reads one, and nothing of how each is written down", () => {
    expect(Object.keys(template).toSorted()).toEqual(["ACCENT", "TEMPLATES", "colorSheet", "readTemplate"]);
  });

  it("should have each template once, and functions of its own for each", () => {
    expect(TEMPLATES.map(({ id }) => id)).toEqual(["login", "shop", "inventory", "speedometer", "stats", "scoreboard", "dialog", "phone"]);
    expect(new Set(TEMPLATES.map(({ functionName }) => functionName)).size).toBe(TEMPLATES.length);
  });
});

describe.each(TEMPLATES.map((one): readonly [string, ITemplate] => [one.id, one]))("the template %s", (_, one) => {
  it("should be a text with nothing wrong in it, written the way the editor writes one", () => {
    const { document, problems } = parseSheet(one.sheet);

    expect(problems).toEqual([]);
    expect(printSheet(document)).toBe(one.sheet);
  });

  it("should be a document with nothing wrong in it, which a server can show to a player with room to spare", () => {
    const document = readTemplate(one);

    expect(validateDocument(document)).toEqual([]);
    expect(document.textdraws.length).toBeGreaterThan(20);
    expect(document.textdraws.filter(({ scope }) => scope === EScope.PLAYER).length).toBeLessThan(128);
  });

  it("should name every TextDraw after itself, each once, and no longer than Pawn takes", () => {
    const names = readTemplate(one).textdraws.map(({ name }) => name);
    const starts = new Set(names.map(name => name.split("_")[0]));

    expect(new Set(names).size).toBe(names.length);
    expect(starts.size).toBe(1);
    expect(one.id.startsWith([...starts][0]!.slice(0, 5))).toBe(true);
    expect(names.filter(name => name.length > NAME_MAX)).toEqual([]);
  });

  it("should be in any of its colors, which changes what follows the accent of its palette and nothing else", () => {
    const [written, ...others] = one.colors.map(color => readTemplate(one, color));

    expect(others).toHaveLength(2);
    expect(readTemplate(one)).toEqual(written);

    for (const [index, other] of others.entries()) {
      const color = one.colors[index + 1]!;

      expect(other.palettes[0]!.colors.find(({ name }) => name === ACCENT)!.color).toBe(color);
      expect(other.textdraws.map(({ id, position, text }) => ({ id, position, text }))).toEqual(written!.textdraws.map(({ id, position, text }) => ({ id, position, text })));
      expect(other.textdraws.some((textdraw, place) => textdraw.color !== written!.textdraws[place]!.color)).toBe(true);
    }
  });
});

describe("what a template shows of a player", () => {
  it("should be each player's own, which a script can change for one of them", () => {
    const global = (id: string): Array<string> => readTemplate(TEMPLATES.find(one => one.id === id)!).textdraws.filter(({ scope }) => scope === EScope.GLOBAL).map(({ name }) => name);

    expect(global("speedometer").filter(name => /dial|speed$|gear|lock|fuel_(?:back|fill)|engine_(?:back|fill)/.test(name))).toEqual([]);
    expect(global("stats").filter(name => /bar|level|rank|progress|bank$|played$/.test(name))).toEqual([]);
    expect(global("inventory").filter(name => /weight|icon|slot_name|count|chosen/.test(name))).toEqual([]);
    expect(global("shop").filter(name => /cash|chosen|bar|ammo|buy/.test(name))).toEqual([]);
    expect(global("dialog").filter(name => /words|answer(?:_\d)?$/.test(name))).toEqual([]);
    expect(global("scoreboard").filter(name => /line_(?:id|name|score|ping)|page/.test(name))).toEqual([]);
  });
});

describe("a template that says another accent than it is listed with", () => {
  it("should be told of", () => {
    expect(() => readTemplate({ ...TEMPLATES[0]!, colors: [0x12345678] })).toThrow("says no accent");
  });
});
