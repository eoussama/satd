import { describe, expect, it } from "vitest";

import { isLoneArgument, isLoneDeclaration, isSymbol, listActs } from "../../src/helpers/trust.helper.ts";



describe("what is remembered of a script", () => {
  it("should be one argument and nothing behind it", () => {
    for (const source of ["HUD_X + 4.0", "\"Shop\"", "GetLanguageString(playerid, \"a, b); c\")", "gWide[playerid] ? 4.0 : 8.0", "x /* as before */", "y += 10.0", "Float:x", "';'"]) {
      expect(isLoneArgument(source), source).toBe(true);
    }

    for (const source of ["", "  ", "/* x */", "4.0, 5.0", "4.0); Kick(0", "4.0;", "{1}", "x // y", "x /* y", "\"Shop", "x \\", "#emit", "(x", "x)", "a[0", "x\n#define y", "(]"]) {
      expect(isLoneArgument(source), source).toBe(false);
    }
  });

  it("should have arguments of its own behind a text", () => {
    expect(isLoneArgument("\"%d of %d\", gCount, GetMaxPlayers()", true)).toBe(true);
    expect(isLoneArgument("\"%d\", gCount); Kick(0", true)).toBe(false);
  });

  it("should declare a variable and do nothing else", () => {
    for (const source of ["new Text:gTitle", "new PlayerText:card[MAX_PLAYERS][12] = {PlayerText:INVALID_TEXT_DRAW, ...}", "static stock Text:a,\n\tText:b[3]", "public Text:c"]) {
      expect(isLoneDeclaration(source), source).toBe(true);
    }

    for (const source of ["", "gTitle", "new Text:a; Kick(0)", "new Text:a; public OnEvil() { Kick(0); } new b", "new a {Kick(0)}", "new Text:a // b", "new Text:a\n#define b", "stock Evil() { Kick(0)"]) {
      expect(isLoneDeclaration(source), source).toBe(false);
    }
  });

  it("should tell what it calls and changes, and nothing of what only computes", () => {
    expect(listActs("HUD_X + floatround(4.5) * sizeof(gTitle) - (4.0)")).toEqual([]);
    expect(listActs("GetLanguageString(playerid, GetTitle(playerid)) == GetTitle(0)")).toEqual(["GetLanguageString", "GetTitle"]);
    expect(listActs("Float:SendRconCommand (\"password x\")")).toEqual(["SendRconCommand"]);
    expect(listActs("\"Kick(0)\"")).toEqual([]);
    expect(listActs("gAdmin[0] = 1")).toEqual(["gAdmin"]);
    expect(listActs("y += 10.0")).toEqual(["y"]);
    expect(listActs("++gCount")).toEqual(["gCount"]);
    expect(listActs("new Text:a = Text:INVALID_TEXT_DRAW, b[2] = {1, ...}")).toEqual([]);
    expect(listActs("new Text:a = Text:Kick(0)")).toEqual(["Kick"]);
  });

  it("should know a name as the compiler reads one, however long it is", () => {
    expect(["GOLD", "_x", "@a", "A_NAME_THAT_IS_LONGER_THAN_THE_COMPILER_KEEPS"].every(isSymbol)).toBe(true);
    expect(["", "1a", "a b", "a\n#define b", "Café", "a-b"].some(isSymbol)).toBe(false);
  });
});
