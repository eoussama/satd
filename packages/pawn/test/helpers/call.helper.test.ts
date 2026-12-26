import type { IPawnInvocation } from "../../src/types/invocation.type.ts";

import { EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { PAWN_NATIVES } from "../../src/consts/native.const.ts";
import { EPawnCall } from "../../src/enums/call.enum.ts";
import { EPawnProperty } from "../../src/enums/property.enum.ts";
import { findCalls, findNative } from "../../src/helpers/call.helper.ts";
import { tokenize } from "../../src/helpers/token.helper.ts";



/**
 * @description
 * Find the calls of a piece of code
 *
 * @param source - The code
 * @returns The calls
 */
function find(source: string): ReadonlyArray<IPawnInvocation> {
  return findCalls(tokenize(source).tokens).invocations;
}

/**
 * @description
 * Write out what a call passes, each argument as its pieces with a blank between them
 *
 * @param invocation - The call
 * @returns The arguments
 */
function args(invocation: IPawnInvocation | undefined): Array<string> {
  return (invocation?.arguments ?? []).map(tokens => tokens.map(token => token.text).join(" "));
}

describe("findNative", () => {
  it("should find a function by any of its names", () => {
    expect(findNative("TextDrawColor")).toBe(PAWN_NATIVES.TextDrawColor);
    expect(findNative("TextDrawColour")).toBe(PAWN_NATIVES.TextDrawColour);
    expect(findNative("PlayerTextDrawSetPreviewVehicleColours")?.property).toBe(EPawnProperty.PREVIEW_VEHICLE_COLORS);
    expect(findNative("DynPlayerTextSetProportional")?.property).toBe(EPawnProperty.PROPORTIONAL);
  });

  it("should find the function a wrapper is named after", () => {
    expect(findNative("my_TextDrawCreate")).toBe(PAWN_NATIVES.TextDrawCreate);
    expect(findNative("CreatePlayerTextDrawEx")).toBe(PAWN_NATIVES.CreatePlayerTextDraw);
    expect(findNative("YSI_TextDrawFont_")).toBe(PAWN_NATIVES.TextDrawFont);
    expect(findNative("DynamicTextDrawSetPos_")).toBe(PAWN_NATIVES.DynamicTextDrawSetPos);
    expect(findNative("hook_PlayerTextDrawSetStringEx2")).toBe(PAWN_NATIVES.PlayerTextDrawSetString);
    expect(findNative("JB::TextDrawCreate")).toBe(PAWN_NATIVES.TextDrawCreate);
  });

  it("should not take a per-player function for the global one its name ends with", () => {
    expect(findNative("PlayerTextDrawColor")?.scope).toBe(EScope.PLAYER);
    expect(findNative("PlayerTextDrawSetString")?.scope).toBe(EScope.PLAYER);
    expect(findNative("CreatePlayerTextDraw")?.call).toBe(EPawnCall.CREATE);
  });

  it("should not take a name that only starts or ends with a known one for it", () => {
    expect(findNative("TextDrawSetStringForPlayer")).toBeNull();
    expect(findNative("TextDrawGetColor")).toBeNull();
    expect(findNative("MyTextDrawCreate")).toBeNull();
    expect(findNative("TextDrawCreateFast")).toBeNull();
    expect(findNative("TextDrawColorize")).toBeNull();
    expect(findNative("IsValidTextDraw")).toBeNull();
  });

  it("should find nothing for a name that is of no TextDraw function", () => {
    expect(findNative("SendClientMessage")).toBeNull();
    expect(findNative("")).toBeNull();
    expect(findNative("constructor")).toBeNull();
  });
});

describe("findCalls", () => {
  it("should find a call with its name, its function and its arguments", () => {
    const [call] = find("TextDrawLetterSize(td, 0.3, 1.2);");

    expect(call?.name).toBe("TextDrawLetterSize");
    expect(call?.native).toBe(PAWN_NATIVES.TextDrawLetterSize);
    expect(args(call)).toEqual(["td", "0.3", "1.2"]);
    expect(call?.range).toEqual({ start: 0, end: 32 });
  });

  it("should split arguments at the commas that are not inside brackets or strings", () => {
    expect(args(find("TextDrawCreate(pos[0], floatadd(x, 2.0), \"a, b\");")[0])).toEqual(["pos [ 0 ]", "floatadd ( x , 2.0 )", "\"a, b\""]);
    expect(args(find("TextDrawTextSize(td, (1.0, 2.0), {3, 4});")[0])).toEqual(["td", "( 1.0 , 2.0 )", "{ 3 , 4 }"]);
  });

  it("should give no argument for a call that passes nothing, and an empty one where one is left out", () => {
    expect(args(find("TextDrawShowForAll();")[0])).toEqual([]);
    expect(args(find("TextDrawFont(td, );")[0])).toEqual(["td", ""]);
  });

  it("should find a call that runs over several lines, comments among its arguments", () => {
    const [call] = find("TextDrawCreate(\n\t320.0, // x\n\t240.0, /* y */\n\t\"Hello\"\n);");

    expect(args(call)).toEqual(["320.0", "240.0", "\"Hello\""]);
  });

  it("should find several calls on one line", () => {
    expect(find("TextDrawFont(td, 1); TextDrawSetOutline(td, 1);TextDrawSetShadow(td,0);").map(call => call.name)).toEqual(["TextDrawFont", "TextDrawSetOutline", "TextDrawSetShadow"]);
  });

  it("should find a call whatever stands around its parenthesis", () => {
    expect(find("TextDrawFont  (td, 1);").map(call => call.name)).toEqual(["TextDrawFont"]);
    expect(find("TextDrawFont\n(td, 1);").map(call => call.name)).toEqual(["TextDrawFont"]);
  });

  it("should find a call inside another call, and a call that is an argument", () => {
    expect(find("TextDrawShowForPlayer(playerid, TextDrawCreate(1.0, 2.0, \"a\"));").map(call => call.name)).toEqual(["TextDrawShowForPlayer", "TextDrawCreate"]);
  });

  it("should find a wrapper by the name it is called by", () => {
    const [call] = find("td = my_TextDrawCreate(1.0, 2.0, \"a\");");

    expect(call?.name).toBe("my_TextDrawCreate");
    expect(call?.native).toBe(PAWN_NATIVES.TextDrawCreate);
  });

  it("should pass over a name that is not followed by a parenthesis", () => {
    expect(find("new TextDrawFont; x = TextDrawCreate;")).toEqual([]);
  });

  it("should pass over calls in comments and in strings", () => {
    expect(find("// TextDrawFont(td, 1);\n/* TextDrawFont(td, 2); */\nprint(\"TextDrawFont(td, 3);\");")).toEqual([]);
  });

  it("should pass over the functions that only read a TextDraw", () => {
    expect(find("TextDrawGetFont(td); IsValidTextDraw(td); TextDrawSetStringForPlayer(td, playerid, \"a\");")).toEqual([]);
  });

  describe("declarations", () => {
    it("should not take the declaration of a function for a call", () => {
      expect(find("native Text:TextDrawCreate(Float:x, Float:y, text[]);")).toEqual([]);
      expect(find("native TextDrawFont(Text:text, font);")).toEqual([]);
      expect(find("forward PlayerText:CreatePlayerTextDrawEx(playerid, Float:x, Float:y, const text[]);")).toEqual([]);
      expect(find("static stock TextDrawFont_(Text:td, font);")).toEqual([]);
      expect(find("public TextDrawFontEx(Text:td, font);")).toEqual([]);
    });

    it("should not take the definition of a wrapper for a call, and find the call inside it", () => {
      const calls = find("stock Text:TextDrawCreateEx(Float:x, Float:y, const text[])\n{\n\treturn TextDrawCreate(x, y, text);\n}");

      expect(calls.map(call => call.name)).toEqual(["TextDrawCreate"]);
      expect(find("TextDrawFontEx(Text:td, font) { TextDrawFont(td, font); }").map(call => call.name)).toEqual(["TextDrawFont"]);
    });

    it("should not take a #define for a call", () => {
      expect(find("#define TextDrawColour(%0) TextDrawColor(%0)\n#define MyFont(%0) \\\n\tTextDrawFont(%0, 1)")).toEqual([]);
    });

    it("should take a create behind new or static for a call, since it is one", () => {
      expect(find("static PlayerText:td = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"a\");").map(call => call.name)).toEqual(["CreatePlayerTextDraw"]);
    });
  });

  describe("what a create is kept in", () => {
    /**
     * @description
     * Find what the first call of a piece of code is kept in
     *
     * @param source - The code
     * @returns The pieces of the variable, as written
     */
    function target(source: string): Array<string> {
      return (find(source)[0]?.target ?? []).map(token => token.text);
    }

    it("should find a plain variable", () => {
      expect(target("td = TextDrawCreate(1.0, 2.0, \"a\");")).toEqual(["td"]);
      expect(target("td=TextDrawCreate(1.0, 2.0, \"a\");")).toEqual(["td"]);
    });

    it("should find an element of an array, of any depth", () => {
      expect(target("td[3] = TextDrawCreate(1.0, 2.0, \"a\");")).toEqual(["td", "[", "3", "]"]);
      expect(target("hud [ playerid ] [ E_CLOCK ] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"a\");")).toEqual(["hud", "[", "playerid", "]", "[", "E_CLOCK", "]"]);
      expect(target("td[GetSlot(a, b)][i + 1] = TextDrawCreate(1.0, 2.0, \"a\");")).toEqual(["td", "[", "GetSlot", "(", "a", ",", "b", ")", "]", "[", "i", "+", "1", "]"]);
    });

    it("should find a variable that is declared with the create", () => {
      expect(target("new Text:td = TextDrawCreate(1.0, 2.0, \"a\");")).toEqual(["td"]);
      expect(target("static PlayerText: td = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"a\");")).toEqual(["td"]);
    });

    it("should step over a tag in front of the create", () => {
      expect(target("td = Text:TextDrawCreate(1.0, 2.0, \"a\");")).toEqual(["td"]);
    });

    it("should find none for a create whose result is not put in a variable", () => {
      expect(target("return TextDrawCreate(1.0, 2.0, \"a\");")).toEqual([]);
      expect(target("TextDrawCreate(1.0, 2.0, \"a\");")).toEqual([]);
      expect(target("Show(TextDrawCreate(1.0, 2.0, \"a\"));")).toEqual([]);
      expect(target("if (td == TextDrawCreate(1.0, 2.0, \"a\")) {}")).toEqual([]);
      expect(target("td += TextDrawCreate(1.0, 2.0, \"a\");")).toEqual([]);
      expect(target("5 = TextDrawCreate(1.0, 2.0, \"a\");")).toEqual([]);
    });

    it("should find none for a call that does not create", () => {
      expect(target("x = TextDrawFont(td, 1);")).toEqual([]);
    });
  });

  describe("where a call stands", () => {
    it("should tell the function a call is in by the brace that opens it", () => {
      const source = "TextDrawFont(a, 1);\nfirst() {\n\tTextDrawFont(b, 1);\n\tif (x) { TextDrawFont(c, 1); }\n}\nsecond()\n{\n\tTextDrawFont(d, 1);\n}\nTextDrawFont(e, 1);";
      const braces = tokenize(source).tokens.flatMap((token, index) => token.text === "{" ? [index] : []);

      expect(braces).toHaveLength(3);
      expect(find(source).map(call => call.block)).toEqual([-1, braces[0], braces[0], braces[2], -1]);
    });

    it("should tell a call that runs in a loop", () => {
      expect(find("for (new i; i < 5; i++) { td[i] = TextDrawCreate(1.0, 2.0, \"a\"); }")[0]?.isLooped).toBe(true);
      expect(find("for (new i; i < 5; i++) td[i] = TextDrawCreate(1.0, 2.0, \"a\");")[0]?.isLooped).toBe(true);
      expect(find("while (i--) { TextDrawFont(td[i], 1); }")[0]?.isLooped).toBe(true);
      expect(find("do { TextDrawFont(td[i], 1); } while (i--);")[0]?.isLooped).toBe(true);
      expect(find("for (;;) { if (x) { TextDrawFont(td, 1); } }")[0]).toMatchObject({ isLooped: true, isConditional: true });
    });

    it("should tell a call that runs under a condition", () => {
      expect(find("if (IsPlayerAdmin(playerid)) { td = TextDrawCreate(1.0, 2.0, \"a\"); }")[0]?.isConditional).toBe(true);
      expect(find("if (x) td = TextDrawCreate(1.0, 2.0, \"a\");")[0]?.isConditional).toBe(true);
      expect(find("if (x) {} else td = TextDrawCreate(1.0, 2.0, \"a\");")[0]?.isConditional).toBe(true);
      expect(find("if (x) {} else { td = TextDrawCreate(1.0, 2.0, \"a\"); }")[0]?.isConditional).toBe(true);
      expect(find("switch (x) { case 1: td = TextDrawCreate(1.0, 2.0, \"a\"); }")[0]?.isConditional).toBe(true);
      expect(find("switch (x) { default: TextDrawFont(td, 1); }")[0]?.isConditional).toBe(true);
    });

    it("should tell a call that always runs once", () => {
      const source = "public OnGameModeInit()\n{\n\tif (x) { Other(); }\n\tfor (;;) { Other(); }\n\ttd = TextDrawCreate(1.0, 2.0, \"a\");\n\tTextDrawFont(td, 1);\n\treturn 1;\n}";

      for (const call of find(source)) {
        expect(call).toMatchObject({ isLooped: false, isConditional: false });
      }
    });

    it("should not take an order to the compiler before a call for a condition on it", () => {
      expect(find("#if defined X\ntd = TextDrawCreate(1.0, 2.0, \"a\");\n#endif")[0]?.isConditional).toBe(false);
    });

    it("should not take the braces of an order to the compiler for a block", () => {
      expect(find("#define OPEN {\nTextDrawFont(td, 1);")[0]?.block).toBe(-1);
    });
  });

  it("should tell of a call whose parenthesis nothing closes, and not read it", () => {
    const { invocations, unbalanced } = findCalls(tokenize("TextDrawFont(a, 1);\nTextDrawColor(b, 5").tokens);

    expect(invocations.map(call => call.name)).toEqual(["TextDrawFont"]);
    expect(unbalanced.map(token => [token.text, token.start])).toEqual([["TextDrawColor", 20]]);
  });

  it("should find nothing in code that has no TextDraw", () => {
    expect(findCalls([])).toEqual({ invocations: [], unbalanced: [] });
    expect(find("main() { print(\"hi\"); }")).toEqual([]);
  });
});
