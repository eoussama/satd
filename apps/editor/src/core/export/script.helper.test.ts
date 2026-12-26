import type { IExportSettings } from "../types/export.type.ts";

import { createTextDraw, EScope } from "@satd/model";
import { EAccentStyle, EFloatStyle, ELineEnding, EPawnIssueCode, EVariableShape } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { DEFAULT_EXPORT_SETTINGS, DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { isSameNotes, toNotes, toScriptContent, writeScript } from "./script.helper.ts";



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

  it("should be empty with no TextDraw", () => {
    const { code, issues, places } = writeScript([], settings({ functions: true }));

    expect(code).toBe("");
    expect(issues).toEqual([]);
    expect(places.size).toBe(0);
  });
});

describe("what could not be written", () => {
  const { issues } = writeScript(TEXTDRAWS, settings({ floatStyle: EFloatStyle.CLASSIC }));

  it("should be told under the name of its TextDraw, and under the one of the document when it is of none", () => {
    expect(toNotes(issues, TEXTDRAWS, "Hud")).toEqual([{ id: "score", name: "Score", severity: issues[0]?.severity, message: issues[0]?.message }]);
    expect(toNotes([{ ...issues[0]!, textdrawId: null }], TEXTDRAWS, "Hud")).toMatchObject([{ id: null, name: "Hud" }]);
    expect(toNotes([], TEXTDRAWS, "Hud")).toEqual([]);
  });

  it("should be the same as long as nobody could tell it from what was told before", () => {
    const notes = toNotes(issues, TEXTDRAWS, "Hud");

    expect(isSameNotes(notes, toNotes(issues, TEXTDRAWS, "Bank"))).toBe(true);
    expect(isSameNotes(notes, [])).toBe(false);
    expect(isSameNotes(notes, [{ ...notes[0]!, message: "Something else" }])).toBe(false);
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
