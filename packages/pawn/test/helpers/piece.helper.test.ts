import type { IGroup, IPiece, ITextDraw, TPieceKind, TPieceValues } from "@satd/model";

import type { TPawnExportInit } from "../../src/types/index.ts";

import { createTextDraw, EPieceKind, EScope } from "@satd/model";
import { createPiece, getUsualSize, layPiece } from "@satd/piece";
import { describe, expect, it } from "vitest";

import { EColorStyle } from "../../src/enums/color-style.enum.ts";
import { EFloatStyle } from "../../src/enums/float-style.enum.ts";
import { EVariableShape } from "../../src/enums/variable-shape.enum.ts";
import { exportPawn } from "../../src/helpers/export.helper.ts";
import { importPawn } from "../../src/helpers/import.helper.ts";



const SCREEN = { width: 1920, height: 1080 };

/**
 * @description
 * What is exported
 */
interface IDesign {

  /**
   * @description
   * The TextDraws
   */
  readonly textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * The groups they are in
   */
  readonly groups: ReadonlyArray<IGroup>;
}

/**
 * @description
 * Make something ready-made
 *
 * @param kind - What it is
 * @param values - What of its settings is not as it starts
 * @param name - What its group is called
 * @param change - Changes each of its TextDraws
 * @returns It, as a document has it
 */
function make(kind: TPieceKind, values: TPieceValues = {}, name: string = kind, change: (textdraw: ITextDraw) => ITextDraw = textdraw => textdraw): IDesign {
  const shape = createPiece(kind, { x: 200, y: 140 }, getUsualSize(kind, SCREEN), SCREEN);
  const piece: IPiece = { ...shape, values: { ...shape.values, ...values }, without: [], isArranged: false };

  return { textdraws: layPiece(piece).map(textdraw => change({ ...textdraw, part: textdraw.id, group: name })), groups: [{ id: name, name, group: null, piece }] };
}

/**
 * @description
 * Write what is exported
 *
 * @param design - What it is
 * @param init - How it is written
 * @returns The code
 */
function write(design: IDesign, init: TPawnExportInit = {}): string {
  return exportPawn(design.textdraws, { groups: design.groups, comments: true, ...init }).code;
}

/**
 * @description
 * List the comments of a code
 *
 * @param code - The code
 * @returns The lines
 */
function comments(code: string): ReadonlyArray<string> {
  return code.split("\n").map(line => line.trim()).filter(line => line.startsWith("//"));
}

describe("a bar in the code", () => {
  it("should have over it how full it is and how wide its fill is when it is full, whatever it is now", () => {
    for (const full of [0, 60, 100]) {
      const [line = ""] = comments(write(make(EPieceKind.BAR, { full }, "Health")));
      const [, wide = ""] = /^\/\/ Health, \d+% full\. bar_fill is ([\d.]+) wide when it is full$/.exec(line) ?? [];
      const fill = make(EPieceKind.BAR, { full: 100 }).textdraws[1];

      expect(line).toContain(`, ${full}% full.`);
      expect(Number(wide)).toBeCloseTo(fill?.textSize.x ?? 0, 3);
    }
  });

  it("should say that one that goes up grows from the bottom", () => {
    expect(comments(write(make(EPieceKind.BAR, { direction: "up", border: 0 })))).toEqual(["// bar, 60% full. bar_fill is 10.0 high when it is full, and grows from the bottom"]);
  });

  it("should name the fill as the code does, and write the number as the others are", () => {
    const player = (textdraw: ITextDraw): ITextDraw => ({ ...textdraw, scope: EScope.PLAYER });

    expect(comments(write(make(EPieceKind.BAR, { border: 0 }), { variables: EVariableShape.ARRAY }))[0]).toMatch(/\. \w+\[1\] is 120\.0 wide/);
    expect(comments(write(make(EPieceKind.BAR, { border: 0 }, "bar", player), { floatStyle: EFloatStyle.CLASSIC }))[0]).toContain(". bar_fill[playerid] is 120.000000 wide");
  });

  it("should say no size of a fill that was given one by hand or taken out, nor anything while comments are off", () => {
    const own = (textdraw: ITextDraw): ITextDraw => textdraw.id === "bar_fill" ? { ...textdraw, own: ["textSize"] } : textdraw;
    const bar = make(EPieceKind.BAR);

    expect(comments(write(make(EPieceKind.BAR, {}, "bar", own)))).toEqual(["// bar, 60% full"]);
    expect(comments(write({ ...bar, textdraws: bar.textdraws.slice(0, 1) }))).toEqual(["// bar, 60% full"]);
    expect(comments(write(bar, { comments: false }))).toEqual([]);
    expect(comments(write({ ...bar, groups: bar.groups.map(group => ({ ...group, name: "" })) }))[0]).toMatch(/^\/\/ 60% full\. /);
  });

  it("should leave everything else ready-made with its name alone", () => {
    for (const kind of [EPieceKind.PANEL, EPieceKind.BUTTON, EPieceKind.FRAME, EPieceKind.GRADIENT, EPieceKind.WINDOW]) {
      expect(comments(write(make(kind)))).toEqual([`// ${kind}`]);
    }
  });
});

describe("a ring in the code", () => {
  it("should have its steps in one array, from the top on, with what a script goes by over it", () => {
    const code = write(make(EPieceKind.RADIAL, {}, "Fuel"));

    expect(code).toContain("new Text:radial_middle;\nnew Text:radial_step[24];\nnew Text:radial_label;\n");
    expect(code).not.toMatch(/radial_step_\d/);
    expect(comments(code)).toEqual(["// Fuel, 60% full: 14 of its 24 steps are lit", "// radial_step[i] is 0x4CC38AFF while i is below 14, and 0x2A3440FF from there on"]);
    expect([...code.matchAll(/^radial_step\[(\d+)\] = /gm)].map(([, place]) => Number(place))).toEqual(Array.from({ length: 24 }, (_, index) => 23 - index));
    // What the comment says is what the lines after it do.
    expect([...code.matchAll(/^TextDrawColou?r\(radial_step\[(\d+)\], (\w+)\);/gm)].every(([, place, color]) => color === (Number(place) < 14 ? "0x4CC38AFF" : "0x2A3440FF"))).toBe(true);
  });

  it("should have them in an array of their own beside that of all others", () => {
    const { groups, textdraws } = make(EPieceKind.RADIAL, { dots: 8 });
    const code = write({ groups, textdraws: [createTextDraw({ id: "a", name: "a", text: "A" }), ...textdraws] }, { variables: EVariableShape.ARRAY, globalArray: "hud" });

    expect(code).toContain("new Text:hud[3];\nnew Text:radial_step[8];\n");
    expect(code).toMatch(/hud\[2\] = TextDrawCreate\([^)]*"60%"/);
  });

  it("should have room in the array for a step that stayed as the ring was given fewer, which one does that was locked", () => {
    const { groups, textdraws } = make(EPieceKind.RADIAL, { dots: 8 });
    const left = { ...createTextDraw({ id: "radial_step_20", name: "radial_step_20" }), part: "radial_step_20", group: "radial" };
    const code = write({ groups, textdraws: [...textdraws, left] });

    expect(code).toContain("new Text:radial_step[20];\n");
    expect(code).toContain("radial_step[19] = ");
  });

  it("should be kept for each player where it is made for each, and written so", () => {
    const code = write(make(EPieceKind.RADIAL, { dots: 12, full: 0 }, "radial", textdraw => ({ ...textdraw, scope: EScope.PLAYER })), { colorStyle: EColorStyle.DECIMAL });

    expect(code).toContain("new PlayerText:radial_step[MAX_PLAYERS][12];");
    expect(comments(code)).toEqual(["// radial, 0% full: 0 of its 12 steps are lit", "// radial_step[playerid][i] is 1287883519 while i is below 0, and 708067583 from there on"]);
  });

  it("should have a name that is free, of what its TextDraws have in common", () => {
    const first = make(EPieceKind.RADIAL, { dots: 8 }, "One");
    const second = make(EPieceKind.RADIAL, { dots: 8 }, "Two", textdraw => ({ ...textdraw, id: `${textdraw.id}#2`, name: textdraw.name.replace(/_(\d+)$/, (_, number) => `_${Number(number) + 8}`).replace(/(middle|label)$/, "$12") }));
    const third = make(EPieceKind.RADIAL, { dots: 8 }, "Three", textdraw => ({ ...textdraw, id: `${textdraw.id}#3`, name: textdraw.name.replace("radial", "fuel") }));
    const code = write({ textdraws: [first, second, third].flatMap(({ textdraws }) => textdraws), groups: [first, second, third].flatMap(({ groups }) => groups) });

    expect([...code.matchAll(/^new Text:(\w+)\[8\];$/gm)].map(([, name]) => name)).toEqual(["radial_step", "radial_step_2", "fuel_step"]);
  });

  it("should have as many places as it has steps, also where some were taken out", () => {
    const ring = make(EPieceKind.RADIAL, { dots: 8 });
    const code = write({ ...ring, textdraws: ring.textdraws.filter(({ id }) => id !== "radial_step_8" && id !== "radial_step_2") });

    expect(code).toContain("new Text:radial_step[8];");
    expect(code).not.toMatch(/radial_step\[[17]\]/);
  });

  it("should be variables as any others where not all of its steps are made for the same, and say no more than how full it is", () => {
    const code = write(make(EPieceKind.RADIAL, { dots: 8 }, "radial", textdraw => textdraw.id === "radial_step_3" ? { ...textdraw, scope: EScope.PLAYER } : textdraw));

    expect(code).toContain("new Text:radial_step_1;");
    expect(code).toContain("new PlayerText:radial_step_3[MAX_PLAYERS];");
    expect(comments(code)).toEqual(["// radial, 60% full: 5 of its 8 steps are lit"]);
  });

  it("should say nothing of an array its steps have free places of, as one of the script the design was read from", () => {
    const ring = make(EPieceKind.RADIAL, { dots: 8 }, "Fuel");
    const [read] = importPawn("new Text:hud[40];\nhud[0] = TextDrawCreate(1.0, 2.0, \"a\");\n").textdraws;
    const code = write({ ...ring, textdraws: [read!.textdraw, ...ring.textdraws] }, { variables: EVariableShape.SCRIPT, homes: { [read!.textdraw.id]: read!.home } });

    expect(code).toContain("hud[2] = TextDrawCreate(");
    expect(comments(code)).toEqual(["// Fuel, 60% full: 5 of its 8 steps are lit"]);
  });

  it("should tell its two colors by the names they go by, and define both though no step has the one of them, as long as they are told", () => {
    const defines = [{ key: "g", name: "gold", value: 0xF2C14EFF, heading: "Los Santos" }, { key: "i", name: "ink", value: 0x10141FFF, heading: "Los Santos" }, { key: "m", name: "mint", value: 1, heading: "Los Santos" }];
    const ring = make(EPieceKind.RADIAL, { "dots": 8, "full": 100, "color": 0xF2C14EFF, "background": 0x10141F80, "text-kind": "none" }, "Fuel");
    const named = Object.fromEntries(ring.textdraws.filter(({ part }) => part?.startsWith("radial_step") === true).map(({ id }) => [id, { color: { define: "g" } }]));
    const init = { defines, named, pieces: { Fuel: { color: { define: "g" }, background: { define: "i", alpha: 128 } } } };
    const code = write(ring, init);

    expect(code).toContain("#define TD_COLOR_GOLD 0xF2C14EFF\n#define TD_COLOR_INK 0x10141FFF\n\nnew Text:");
    expect(comments(code)).toEqual(["// Los Santos", "// Fuel, 100% full: 8 of its 8 steps are lit", "// radial_step[i] is TD_COLOR_GOLD while i is below 8, and (TD_COLOR_INK & 0xFFFFFF00) | 0x80 from there on"]);
    expect(code.match(/TextDrawColour\(radial_step\[\d\], TD_COLOR_GOLD\);/g)).toHaveLength(8);

    expect(write(ring, { ...init, comments: false })).not.toContain("COLOR_INK");
    expect(write({ ...ring, textdraws: ring.textdraws.filter(({ part }) => part === "radial_middle") }, init)).not.toContain("COLOR_");
    expect(comments(write(ring, { ...init, defines: [] }))[1]).toBe("// radial_step[i] is 0xF2C14EFF while i is below 8, and 0x10141F80 from there on");
  });

  it("should be read back as the very TextDraws it was written from, in every way variables are written", () => {
    for (const variables of [EVariableShape.NAMED, EVariableShape.ARRAY, EVariableShape.SCRIPT]) {
      for (const scope of [EScope.GLOBAL, EScope.PLAYER]) {
        for (const functions of [false, true]) {
          const { groups, textdraws } = make(EPieceKind.RADIAL, { dots: "smooth", full: 35 }, "radial", textdraw => ({ ...textdraw, scope }));
          const { code, issues } = exportPawn(textdraws, { groups, comments: true, variables, functions });
          const read = importPawn(code);
          const strip = (list: ReadonlyArray<ITextDraw>): ReadonlyArray<unknown> => list.map(({ group: _group, id: _id, name: _name, part: _part, ...fields }) => fields);

          expect(issues).toEqual([]);
          expect(read.issues).toEqual([]);
          expect(strip(read.textdraws.map(({ textdraw }) => textdraw))).toEqual(strip(textdraws));
        }
      }
    }
  });
});
