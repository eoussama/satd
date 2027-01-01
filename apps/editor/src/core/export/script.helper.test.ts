import type { ITextDraw } from "@satd/model";

import type { IExportSettings } from "../types/export.type.ts";

import { createTextDraw, EScope, ESeverity } from "@satd/model";
import { EAccentStyle, EFloatStyle, ELineEnding, EPawnIssueCode, EPawnTarget, EVariableShape } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { GILDED, SHOP } from "../../test/palettes.ts";
import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { readScript } from "../import/reading.helper.ts";
import { toCopiedRead } from "./options.helper.ts";
import { toScriptContent, writeScript } from "./script.helper.ts";



const TEXTDRAWS = [
  createTextDraw({ id: "clock", name: "Clock", scope: EScope.PLAYER, text: "12:00", outline: 1 }),
  createTextDraw({ id: "logo", name: "Logo", text: "TextDrawCreate(\"no\")" }),
  createTextDraw({ id: "score", name: "Score", scope: EScope.PLAYER, text: "9", letterSize: { x: 0.29, y: 1 } }),
];

/**
 * @description
 * Make the settings of a project
 *
 * @param pawn - What differs from how a project is written by default
 * @returns The settings
 */
function settings(pawn: Partial<IExportSettings["pawn"]> = {}): IExportSettings {
  return { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_PAWN_SETTINGS, ...pawn } };
}

/**
 * @description
 * Read the lines the script says are of a TextDraw
 *
 * @param pawn - What differs from how a project is written by default
 * @param id - The id of the TextDraw
 * @returns The lines
 */
function linesOf(pawn: Partial<IExportSettings["pawn"]>, id: string): Array<string> {
  const { code, places } = writeScript(TEXTDRAWS, settings(pawn));
  const place = places.get(id);

  return code.split(/\r?\n/).slice(place?.start, place?.end);
}

describe("a script", () => {
  it("should be the code the pawn package writes with the settings of the project", () => {
    const { code, issues } = writeScript(TEXTDRAWS, settings());

    expect(code).toContain("new PlayerText:Clock[MAX_PLAYERS];\nnew Text:Logo;");
    expect(code).toContain("PlayerTextDrawSetOutline(playerid, Clock[playerid], 1);");
    expect(issues).toEqual([]);
  });

  it("should know the lines of each TextDraw: the one that creates it and those that set it", () => {
    expect(linesOf({}, "clock")).toEqual([
      "Clock[playerid] = CreatePlayerTextDraw(playerid, 0.0, 0.0, \"12:00\");",
      "PlayerTextDrawSetOutline(playerid, Clock[playerid], 1);",
    ]);
    expect(linesOf({}, "logo")).toEqual(["Logo = TextDrawCreate(0.0, 0.0, \"TextDrawCreate(\\\"no\\\")\");"]);
    expect(linesOf({ lineEnding: ELineEnding.CRLF }, "score")).toHaveLength(2);
  });

  it("should know them when functions put the TextDraws of a scope together, and arrays number them", () => {
    const wrapped = { functions: true, variables: EVariableShape.ARRAY };

    expect(linesOf(wrapped, "logo")[0]).toContain("GlobalTextDraws[0] = TextDrawCreate(");
    expect(linesOf(wrapped, "clock")[0]).toContain("PlayerTextDraws[playerid][0] = CreatePlayerTextDraw(");
    expect(linesOf(wrapped, "score")).toEqual([
      "\tPlayerTextDraws[playerid][1] = CreatePlayerTextDraw(playerid, 0.0, 0.0, \"9\");",
      "\tPlayerTextDrawLetterSize(playerid, PlayerTextDraws[playerid][1], 0.29, 1.0);",
    ]);
  });

  it("should tell what the package says could not be written exactly, with the TextDraw it is of", () => {
    const { issues } = writeScript(TEXTDRAWS, settings({ floatStyle: EFloatStyle.CLASSIC }));

    expect(issues.map(issue => [issue.code, issue.textdrawId])).toEqual([[EPawnIssueCode.INEXACT_FLOAT, "score"]]);
  });

  it("should compile whatever a TextDraw is called: a name the includes of a script have is written as another, which is told", () => {
    const textdraws = [createTextDraw({ id: "m", name: "main" }), createTextDraw({ id: "p", name: "printf", scope: EScope.PLAYER })];
    const { code, issues, places } = writeScript(textdraws, settings());

    expect(code).toContain("new Text:main_;\nnew PlayerText:printf_[MAX_PLAYERS];");
    expect(code).toContain("main_ = TextDrawCreate(");
    expect(issues.map(issue => [issue.code, issue.textdrawId])).toEqual([[EPawnIssueCode.NAME_CHANGED, "m"], [EPawnIssueCode.NAME_CHANGED, "p"]]);
    expect([...places.keys()]).toEqual(["m", "p"]);
  });

  it("should name an array what the includes do not have, and ask nothing of the names no variable is given", () => {
    const { code, issues } = writeScript([createTextDraw({ id: "m", name: "main" })], settings({ variables: EVariableShape.ARRAY, globalArray: "random" }));

    expect(code).toContain("new Text:random_[1];");
    expect(issues.map(issue => [issue.code, issue.textdrawId, issue.message])).toEqual([[EPawnIssueCode.NAME_CHANGED, null, "\"random\" is a name the includes of a script have already. The array is exported as random_."]]);
  });

  it("should name the functions what the includes do not have, all of them alike, where one of those it has would be theirs", () => {
    const pawn = { functions: true, functionName: "Dialog" };
    const [clock, logo] = TEXTDRAWS as [ITextDraw, ITextDraw];
    const { code, issues } = writeScript([clock, logo], settings(pawn));

    expect([...code.matchAll(/^stock (\w+)/gm)].map(([, name]) => name)).toEqual(["CreateGlobalDialog_", "ShowGlobalDialog_", "HideGlobalDialog_", "CreatePlayerDialog_", "ShowPlayerDialog_", "HidePlayerDialog_"]);
    expect(issues.map(issue => issue.message)).toEqual(["\"ShowPlayerDialog\" is a name the includes of a script have already. The functions are named after Dialog_."]);

    // With no per-player TextDraw there is no function by that name.
    expect(writeScript([logo], settings(pawn))).toMatchObject({ code: expect.stringContaining("stock CreateGlobalDialog()"), issues: [] });
    expect(writeScript([logo], settings({ ...pawn, functions: false })).issues).toEqual([]);
  });

  it("should write no text with spaces at its end and none that is empty, for either server", () => {
    const texts = ["Hello ", "One ~n~Two   ", " Indented", " ", ""].map((text, index) => createTextDraw({ id: `t${index}`, name: `T${index}`, text }));

    for (const target of Object.values(EPawnTarget)) {
      const { code, issues } = writeScript(texts, settings({ target }));

      expect(code.match(/"[^"]*"/g)).toEqual(["\"Hello\"", "\"One ~n~Two\"", "\" Indented\"", "\"_\"", "\"_\""]);
      expect(issues).toEqual([]);
    }
  });

  it("should write what imported code computed as it was, for a text the user did not change", () => {
    const textdraw = createTextDraw({ id: "a", name: "A", text: "Hello " });
    const read = { a: { setters: [], arguments: { text: { source: "GetTitle()", value: "Hello " } } } };

    expect(writeScript([textdraw], { ...settings(), read }).code).toContain("TextDrawCreate(0.0, 0.0, GetTitle());");
    expect(writeScript([{ ...textdraw, text: "Hello  " }], { ...settings(), read }).code).toContain("TextDrawCreate(0.0, 0.0, \"Hello\");");
  });

  it("should name what the game has no letter for, with what comes nearest, and what does not show by its number", () => {
    const textdraws = ["Da\u0161", "a\u200Bb ", "\u2192"].map((text, index) => createTextDraw({ id: `t${index}`, name: `T${index}`, text }));
    const { code, issues } = writeScript([...textdraws, createTextDraw({ id: "n", name: "h\u200Bud" })], settings());

    expect(code.match(/"[^"]*"/g)).toEqual(["\"Da\"", "\"ab\"", "\"_\"", "\"_\""]);
    expect(issues.map(issue => [issue.textdrawId, issue.message])).toEqual(expect.arrayContaining([
      ["t0", "The game has no \u0161, which is left out. The nearest it has is s."],
      ["t1", "There is a character in it that does not show (U+200B), which is left out. Delete it, or type the text anew."],
      ["t2", "The game has no \u2192, which is left out. The nearest it has is ~>~."],
      ["n", expect.stringContaining("h[U+200B]ud")],
    ]));
  });

  describe("under the names of the script the TextDraws were imported from", () => {
    const { textdraws: found } = readScript("new PlayerText:cardTD[MAX_PLAYERS][CARDS];\ncardTD[playerid][0] = CreatePlayerTextDraw(playerid, HUD_X + random(4), 2.0, \"A\");\ng_Shop[1] = TextDrawCreate(1.0, 2.0, \"B \");");
    const [card, shop] = found.map(({ textdraw }) => ({ ...textdraw, name: `my ${textdraw.id}` })) as [ITextDraw, ITextDraw];
    const project = { ...settings({ variables: EVariableShape.SCRIPT }), read: Object.fromEntries(found.map(({ read, textdraw }) => [textdraw.id, read])) };

    it("should be what the script keeps each in, with nothing said of the names they have here", () => {
      const { added, code, issues } = writeScript([card, shop], project);

      expect(code).toContain("new PlayerText:cardTD[MAX_PLAYERS][CARDS];\nnew Text:g_Shop[2];\n\ncardTD[playerid][0] = CreatePlayerTextDraw(playerid, HUD_X + random(4), 2.0, \"A\");");
      expect(code).toContain("g_Shop[1] = TextDrawCreate(1.0, 2.0, \"B\");");
      expect(added).toBe(0);
      expect(issues.map(({ message, severity }) => [severity, message])).toEqual([
        [null, "The code takes CARDS and HUD_X from its script, and compiles there."],
        [null, expect.stringContaining("Declared here, since the code that was read does not: g_Shop.")],
      ]);
    });

    it("should tell quietly of what was added, under a name the includes do not have, and count it", () => {
      const { added, code, issues } = writeScript([shop, createTextDraw({ id: "m", name: "main" })], project);

      expect(code).toContain("new Text:main_;");
      expect(added).toBe(1);
      expect(issues.filter(issue => issue.textdrawId === "m")).toEqual([expect.objectContaining({ code: EPawnIssueCode.ADDED_TEXTDRAW, severity: null, message: "It is not in the script. It has a variable of its own, main_." })]);
    });

    it("should warn of an array that has no place for what was added", () => {
      const { textdraws: [only] } = readScript("new Text:td[1];\ntd[0] = TextDrawCreate(1.0, 2.0, \"A\");");
      const { added, issues } = writeScript([only!.textdraw, createTextDraw({ id: "b", name: "B" })], { ...project, read: { [only!.textdraw.id]: only!.read } });

      expect(added).toBe(1);
      expect(issues.map(issue => [issue.code, issue.severity])).toEqual([[EPawnIssueCode.ARRAY_FULL, ESeverity.WARNING]]);
    });

    it("should tell a TextDraw of the script that cannot have its name there from one that was added, and from a copy", () => {
      const { textdraws: [first, second] } = readScript("new Text:td;\ntd = TextDrawCreate(1.0, 2.0, \"A\");\nnew PlayerText:td[MAX_PLAYERS];\ntd[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"B\");");
      const design = [first!.textdraw, second!.textdraw, createTextDraw({ id: "b", name: "B" }), { ...first!.textdraw, id: "c", name: "C" }];
      const read = { [first!.textdraw.id]: first!.read, [second!.textdraw.id]: second!.read, c: toCopiedRead(design[3]!, first!.read) };

      expect(writeScript(design, { ...project, read })).toMatchObject({ added: 2, renamed: 1 });
      expect(writeScript(design.slice(0, 1), { ...project, read })).toMatchObject({ added: 0, renamed: 0 });
    });

    it("should give a part of the document what it has in all of it", () => {
      const { textdraws: [only] } = readScript("new Text:td[4];\ntd[0] = TextDrawCreate(1.0, 2.0, \"A\");");
      const design = [only!.textdraw, createTextDraw({ id: "b", name: "B" }), createTextDraw({ id: "c", name: "C" })];

      expect(writeScript(design.slice(2), { ...project, read: { [only!.textdraw.id]: only!.read } }, design).code).toContain("td[2] = TextDrawCreate(");
    });

    it("should be the names they have here while none of them was imported", () => {
      expect(writeScript(TEXTDRAWS, project)).toEqual(writeScript(TEXTDRAWS, settings()));
      expect(writeScript([createTextDraw({ id: "m", name: "main" })], project).issues.map(issue => issue.code)).toEqual([EPawnIssueCode.NAME_CHANGED]);
      expect(writeScript(TEXTDRAWS, project).added).toBeNull();
    });
  });

  it("should have the name of a group over what is in it, and tell the lines of a TextDraw without it", () => {
    const groups = [{ id: "face", name: "Clock face", group: null }];
    const grouped = TEXTDRAWS.map(textdraw => textdraw.id === "score" ? textdraw : { ...textdraw, group: "face" });
    const { code, places } = writeScript(grouped, settings({ declarations: false }), grouped, groups);
    const lines = code.split("\n");

    expect(lines[0]).toBe("// Clock face");
    expect(lines.filter(line => line.startsWith("//"))).toHaveLength(1);
    expect(lines[places.get("clock")?.start ?? 0]).toContain("CreatePlayerTextDraw");
    expect(writeScript(grouped, settings({ declarations: false, comments: false }), grouped, groups).code).toBe(writeScript(TEXTDRAWS, settings({ declarations: false })).code);
  });

  describe("with the colors of palettes by their names", () => {
    const gold = createTextDraw({ id: "gold", name: "title", ...GILDED });
    const names = settings({ paletteColors: EPaletteColors.NAMES });

    it("should define each above the code, and be as it was with their values", () => {
      expect(writeScript([gold], names, [gold], [], [SHOP]).code).toMatch(/^\/\/ Los Santos\n#define TD_COLOR_GOLD 0xF2C14EFF\n\nnew Text:title;\n[\s\S]*TextDrawColour\(title, TD_COLOR_GOLD\);\n/);
      expect(writeScript([gold], settings(), [gold], [], [SHOP])).toEqual(writeScript([{ ...gold, named: undefined }], settings()));
    });

    it("should tell of a name that a TextDraw has that is not written, and of one the includes have", () => {
      const other = createTextDraw({ id: "other", name: "TD_COLOR_GOLD" });
      const palette = { ...SHOP, colors: SHOP.colors.map(color => ({ ...color, name: "CAMERA_CUT" })) };

      expect(writeScript([gold], names, [gold, other], [], [SHOP]).issues.map(({ message, textdrawId }) => [textdrawId, message])).toEqual([[null, "gold of Los Santos is written as TD_COLOR_GOLD_2, since the code has the name TD_COLOR_GOLD already."]]);
      expect(writeScript([gold], names, [gold], [], [palette]).issues.map(({ message }) => message)).toEqual(["CAMERA_CUT of Los Santos is written as CAMERA_CUT_2, since the code has the name CAMERA_CUT already."]);
    });

    it("should be named otherwise than what the script the project is from has, and be none of what the code takes from it", () => {
      const { textdraws: [found] } = readScript("new Text:td;\ntd = TextDrawCreate(TD_COLOR_GOLD + random(2), 2.0, \"A\");\nTextDrawColor(td, gColor);");
      const { code, issues } = writeScript([{ ...found!.textdraw, ...GILDED }], { ...settings({ variables: EVariableShape.SCRIPT, paletteColors: EPaletteColors.NAMES }), read: { [found!.textdraw.id]: found!.read } }, undefined, [], [SHOP]);

      expect(code).toContain("#define TD_COLOR_GOLD_2 0xF2C14EFF\n");
      expect(code).toContain("TextDrawColour(td, TD_COLOR_GOLD_2);");
      expect(issues.map(({ message }) => message)).toContain("The code takes TD_COLOR_GOLD from its script, and compiles there.");
    });
  });

  it("should name a function otherwise than what the script has, and give it that name again in the script that comes of it", () => {
    const write = (source: string): ReturnType<typeof writeScript> => {
      const found = readScript(source).textdraws;

      return writeScript(found.map(({ textdraw }) => textdraw), { ...settings({ variables: EVariableShape.SCRIPT, functions: true }), read: Object.fromEntries(found.map(({ read, textdraw }) => [textdraw.id, read])) });
    };

    const { code, issues } = write("new Text:CreateGlobalTextDraws;\nCreateGlobalTextDraws = TextDrawCreate(1.0, 2.0, \"A\");");

    expect(code.match(/^(?:new|stock) .*/gm)).toEqual(["new Text:CreateGlobalTextDraws;", "stock CreateGlobalTextDraws_2()", "stock ShowGlobalTextDraws(playerid)", "stock HideGlobalTextDraws(playerid)"]);
    expect(issues.map(({ message, severity }) => [severity, message])).toEqual([[ESeverity.WARNING, "The function CreateGlobalTextDraws is written as CreateGlobalTextDraws_2, since the code has that name already."]]);
    expect(write(code).code).toBe(code);
  });

  it("should be empty with no TextDraw", () => {
    const { code, issues, places } = writeScript([], settings({ functions: true }));

    expect(code).toBe("");
    expect(issues).toEqual([]);
    expect(places.size).toBe(0);
  });
});

describe("what a file of code holds", () => {
  it("should be the text of code that is the same in every encoding", () => {
    expect(toScriptContent("x = \"\\xAE;\";", EAccentStyle.ESCAPED)).toBe("x = \"\\xAE;\";");
  });

  it("should be the bytes of Windows-1252 when the accented letters are written as they are", () => {
    expect(toScriptContent("\"®€\"", EAccentStyle.RAW)).toEqual(Uint8Array.from([34, 174, 128, 34]));
  });

  it("should be the text when Windows-1252 does not have a character of it", () => {
    expect(toScriptContent("\"привет\"", EAccentStyle.RAW)).toBe("\"привет\"");
  });
});
