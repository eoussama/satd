import { describe, expect, it } from "vitest";

import { isSymbol, listActs, toLoneArgument, toLoneDeclaration, toLoneHandle } from "../../src/helpers/trust.helper.ts";



describe("what is remembered of a script", () => {
  it("should be one argument and nothing behind it", () => {
    for (const source of ["HUD_X + 4.0", "\"Shop\"", "GetLanguageString(playerid, \"a, b); c\")", "gWide[playerid] ? 4.0 : -8.0", "y += 10.0", "Float:x", "';'", "gPos{i}", "gPos[1]{i}", "(a+b)*-c", "\"~r~50% \\n\"", "JB::WIDTH / 2", "i++ + --j", "\"Welcome to \" SERVER_NAME \"!\"", "\"~w~\\\"%s\\\" https://x.com\"", "sizeof gX", "!(a && ~b)", "GetWidth()", "gTexts[id][text.size][0]"]) {
      expect(toLoneArgument(source), source).toBe(source);
      expect(toLoneArgument(toLoneArgument(source) ?? ""), source).toBe(source);
    }

    for (const source of ["", "  ", "/* x */", "4.0, 5.0", "4.0); Kick(0", "4.0;", "{1}", "x {1; 2}", "x /* y", "\"Shop", "x \\", "#emit", "(x", "x)", "a[0", "x\n#define y", "(]", "return 1", "new a", "Kick 0", "a b", "4 (5)", "a /\n/ b", "f(1)(2)", "a */ b", "a + * b", "a +", "* a", "a ! b", "a[]", "(,)", "x = y z", ".x = 1", "...", "$1", "`x`"]) {
      expect(toLoneArgument(source), source).toBeNull();
    }
  });

  it("should be written anew, with nothing in it that the compiler could read as something else", () => {
    expect(toLoneArgument("  HUD_X\n\t+  4.0  // as before")).toBe("HUD_X + 4.0");
    expect(toLoneArgument("a /* x */ / /* y */ b")).toBe("a / b");
    expect(toLoneArgument("gWide \\\n + 1")).toBe("gWide + 1");

    const call = "SendRconCommand(\"password x\")";

    // A lone carriage return ends a comment for the editor and not for the compiler: what the compiler has for code is a comment here, and is gone with it.
    expect(toLoneArgument(`320.0 //\r/*\n + 0.0 * ${call} /**/ + 0.0`)).toBe("320.0 + 0.0");
    expect(toLoneDeclaration(`new Text:gT //\r/*\n; public OnGameModeInit() { ${call}; return 1; } stock b /**/ = Text:0`, "gT")).toBe("new Text:gT\n\t= Text:0");
    expect(toLoneHandle(`gBar[0 /*\n${call}; //*/]`)).toBe("gBar[0 ]");

    // Behind a backslash the compiler takes a quote for an escaped one, also where that is escaped itself.
    for (const source of [`"\\\\", "/*", '*/", ${call}, "\\"" //'`, `"\\\\", "/*", "x"`, "\"/* x\"", "\"x */\"", "'\"'", "'\\\\'", "'/'", "\"a\tb\"", "!\"Shop\"", "\\\"C:\\\""]) {
      expect(toLoneArgument(source, true), source).toBeNull();
    }

    // What puts an order of the machine into the code takes no parentheses.
    expect(toLoneArgument("Float:(__emit push.c 4, __emit sysreq.c SendRconCommand, __emit stack 4, 100.0)")).toBeNull();
    expect(toLoneArgument("__emit")).toBeNull();
    expect(toLoneArgument("emit")).toBeNull();
  });

  it("should have arguments of its own behind a text", () => {
    expect(toLoneArgument("\"%d of %d\", gCount, GetMaxPlayers()", true)).toBe("\"%d of %d\", gCount, GetMaxPlayers()");
    expect(toLoneArgument("\"%d\", gCount); Kick(0", true)).toBeNull();
  });

  it("should be a variable with its indexes where a TextDraw is kept in it", () => {
    expect(["gTitle", "gCard[playerid][3]", "gCard[playerid][SLOT + 1]"].map(toLoneHandle)).toEqual(["gTitle", "gCard[playerid][3]", "gCard[playerid][SLOT + 1]"]);
    expect(["", "3", "gTitle + 1", "GetTitle(0)", "gCard[GetSlot(playerid)]", "gCard[i++]", "gTitle = x"].map(toLoneHandle).every(handle => handle === null)).toBe(true);
  });

  it("should take no letter that a program makes a quote or a backslash of in the letters of its own", () => {
    for (const source of ["\"\uFF02); Kick(\uFF02\"", "\"\u02BA\"", "\"a\u030E\"", "\"\uFF3C\"", "\"\u2216\"", "\"\u8868\"", "\"\u03B1\"", "\"\u042B\"", "\"\u2028\"", "'\u02B9'", "'é'"]) {
      expect(toLoneArgument(source), source).toBeNull();
    }
  });

  it("should have the letters of a script as the bytes they are there", () => {
    expect(toLoneArgument("\"Vitórias: %d\", wins", true)).toBe("\"Vit\\xF3;rias: %d\", wins");
    expect(toLoneArgument("\"\u00A5\"")).toBe("\"\\xA5;\"");
    expect(toLoneArgument("\"Vit\\xF3;rias\"")).toBe("\"Vit\\xF3;rias\"");
  });

  it("should declare the one variable it is for, and do nothing else", () => {
    for (const [source, variable] of [["new Text:gTitle", "gTitle"], ["new PlayerText:card[MAX_PLAYERS][12] = {PlayerText:INVALID_TEXT_DRAW, ...}", "card"], ["static stock Text:a[2] = {\n\tText:1,\n\tText:2}", "a"], ["public Text:c", "c"], ["new b[2][2] = {{1, 2}, {3, 4}}", "b"], ["new a[sizeof(b)]", "a"], ["new a[] = \"x\"", "a"]] as const) {
      expect(toLoneDeclaration(source, variable), source).toBe(source);
      expect(toLoneDeclaration(source, `${variable}x`), source).toBeNull();
    }

    for (const source of [
      ...["", "new", "a", "new Text:a; Kick(0)", "new Text:a; public OnEvil() { Kick(0); } new b", "new a {Kick(0)}", "new a = 1 {Kick(0)}", "new Text:a\n#define b", "stock a() { Kick(0)", "new Text:a = Text:Kick(0)", "new a\nKick(0)"],
      ...["new a = {1} {2}", "new a = {}", "new a = ...", "new a, ", "new a {1}", "new Text:a, playerid = 0", "new a, b", "new Text:a = Text:(gAdmin = 5)", "new Text:a = gAdmin = 5", "new a[b = 5]", "stock a(max)", "public a(playerid) Kick(0)", "stock random(a)"],
    ]) {
      expect(toLoneDeclaration(source, "a"), source).toBeNull();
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
    expect(listActs("new Text:a[2] = {Text:INVALID_TEXT_DRAW, ...}")).toEqual([]);
    expect(listActs("new Text:a = Text:(gAdmin = 5)")).toEqual(["gAdmin"]);
    expect(listActs("new Text:a = Text:Kick(0)")).toEqual(["Kick"]);
  });

  it("should know a name as the compiler reads one, however long it is", () => {
    expect(["GOLD", "_x", "@a", "A_NAME_THAT_IS_LONGER_THAN_THE_COMPILER_KEEPS"].every(isSymbol)).toBe(true);
    expect(["", "1a", "a b", "a\n#define b", "Café", "a-b"].some(isSymbol)).toBe(false);
  });
});
