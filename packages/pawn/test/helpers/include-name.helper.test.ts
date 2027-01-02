import { createTextDraw, EIssueCode, EScope, ESeverity, isVariableName, RESERVED_NAMES } from "@satd/model";
import { describe, expect, it } from "vitest";
import { DEFAULT_EXPORT_OPTIONS, exportPawn, findNameIssues, INCLUDE_NAMES, isIncludeName, MAX_NAME_LENGTH, withOwnNames, withOwnOptions } from "../../src/index.ts";



describe("the names the includes of a script have", () => {
  it("should be those of the core library and of the servers, those a TextDraw is made with among them", () => {
    expect(["main", "printf", "min", "max", "random", "format", "strlen", "tickcount", "Kick", "HTTP", "MAX_PLAYERS", "OnPlayerConnect"].filter(name => !isIncludeName(name))).toEqual([]);
    expect(["TextDrawCreate", "CreatePlayerTextDraw", "PlayerTextDrawSetPreviewRot", "TextDrawColor", "TextDrawColour"].filter(name => !isIncludeName(name))).toEqual([]);
  });

  it("should not have the names people give TextDraws, nor one in another letter case", () => {
    expect(["time", "timer", "clock", "money", "health", "speed", "title", "text", "Main", "Printf", "main_"].filter(isIncludeName)).toEqual([]);
  });

  it("should each be a name the model takes, which the ones it reserves itself are not", () => {
    expect([...INCLUDE_NAMES].filter(name => !isVariableName(name))).toEqual([]);
    expect(RESERVED_NAMES.filter(name => INCLUDE_NAMES.has(name))).toEqual([]);
  });

  it("should be told from how a name is exported", () => {
    expect(isIncludeName(" main ")).toBe(true);
  });
});

/**
 * @description
 * Name TextDraws so that their code compiles
 *
 * @param names - What they are called
 * @returns What each is called in the code
 */
function rename(...names: ReadonlyArray<string>): Array<string> {
  return withOwnNames(names.map((name, index) => createTextDraw({ id: `${index}`, name }))).textdraws.map(({ name }) => name);
}

describe("a name of its own", () => {
  it("should be the name as it is, unless the includes have it", () => {
    expect(rename("clock", "my clock", "main")).toEqual(["clock", "my clock", "main_"]);
  });

  it("should fit what the compiler keeps of a name", () => {
    const longest = [...INCLUDE_NAMES].find(name => name.length === MAX_NAME_LENGTH) ?? "";

    expect(rename(longest)).toEqual([`${longest.slice(0, MAX_NAME_LENGTH - 1)}_`]);
  });

  it("should be one the functions have as they are written, which is cut where it is long", () => {
    const textdraws = [createTextDraw({ id: "a", name: "a", scope: EScope.PLAYER })];
    const name = (functionName: string): string => withOwnOptions({ ...DEFAULT_EXPORT_OPTIONS, functions: true, gamemode: true, functionName }, textdraws).names.functionName;
    const { code } = exportPawn(textdraws, { functions: true, gamemode: true, functionName: name("PlayerNameTagForPlayer") });

    expect(["Shop", "Dialog"].map(name)).toEqual(["Shop", "Dialog_"]);
    expect([...code.matchAll(/^stock (\w+)/gm)].map(([, one = ""]) => one).filter(one => INCLUDE_NAMES.has(one) || one.length > MAX_NAME_LENGTH)).toEqual([]);
  });

  it("should be given to the TextDraws that need one, and told of each", () => {
    const textdraws = ["clock", "main", "main_", "Kick"].map(name => createTextDraw({ id: name, name }));
    const { textdraws: named, issues } = withOwnNames(textdraws);

    expect(named.map(({ id, name }) => [id, name])).toEqual([["clock", "clock"], ["main", "main__2"], ["main_", "main_"], ["Kick", "Kick_"]]);
    expect(named[0]).toBe(textdraws[0]);
    expect(issues.map(({ textdrawId, message }) => [textdrawId, message])).toEqual([
      ["main", "\"main\" is a name the includes of a script have already. It is exported as main__2."],
      ["Kick", "\"Kick\" is a name the includes of a script have already. It is exported as Kick_."],
    ]);
  });

  it("should leave the very list there was when none needs one", () => {
    const textdraws = [createTextDraw({ id: "a", name: "clock" })];

    expect(withOwnNames(textdraws)).toEqual({ textdraws, issues: [] });
    expect(withOwnNames(textdraws).textdraws).toBe(textdraws);
  });
});

describe("the issues of a document whose TextDraws are called what the includes have", () => {
  it("should be one for each, as for a word of the language", () => {
    const issues = findNameIssues(["clock", "random"].map(name => createTextDraw({ id: name, name })));

    expect(issues).toEqual([{
      code: EIssueCode.INVALID_NAME,
      severity: ESeverity.ERROR,
      textdrawId: "random",
      message: "\"random\" is not a name a Pawn variable can have: the includes of a script have it already, for a function or a constant.",
    }]);
  });
});
