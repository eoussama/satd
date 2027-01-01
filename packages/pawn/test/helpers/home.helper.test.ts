import type { IPawnHome } from "../../src/types/home.type.ts";

import { describe, expect, it } from "vitest";

import { findPlaceIndex, splitHandle, toPawnLine } from "../../src/helpers/home.helper.ts";
import { importPawn } from "../../src/helpers/import.helper.ts";
import { tokenize } from "../../src/helpers/token.helper.ts";



/**
 * @description
 * Read what code keeps its TextDraws in
 *
 * @param source - The code
 * @returns What each is kept in, in the order the code creates them
 */
function read(source: string): Array<IPawnHome> {
  return importPawn(source).textdraws.map(({ home }) => home);
}

/**
 * @description
 * Read what code keeps the first TextDraw it creates in
 *
 * @param source - The code
 * @returns What the first one is kept in
 */
function first(source: string): IPawnHome | undefined {
  return read(source)[0];
}

describe("splitHandle", () => {
  it("should take a variable and its indexes apart, and tell where each stands", () => {
    expect(splitHandle("gLogo")).toEqual({ variable: "gLogo", indexes: [] });
    expect(splitHandle("hud [ playerid ][3]")).toEqual({ variable: "hud", indexes: [{ text: "playerid", start: 6, end: 14 }, { text: "3", start: 17, end: 18 }] });
    expect(splitHandle("td[i + (a[2])]")?.indexes.map(({ text }) => text)).toEqual(["i+(a[2])"]);
  });

  it("should be nothing for what is no handle", () => {
    for (const handle of ["", "3", "GetHud(playerid)", "hud[3", "hud]3[", "hud + 1", "a b", "hud[0].x"]) {
      expect(splitHandle(handle)).toBeNull();
    }
  });
});

describe("findPlaceIndex", () => {
  it("should be the last index that is not the player", () => {
    const place = (handle: string, ...players: Array<number>): number => {
      const parts = splitHandle(handle);

      return parts === null ? Number.NaN : findPlaceIndex(parts, players);
    };

    expect(place("hud[playerid][3]", 0)).toBe(1);
    expect(place("hud[3][playerid]", 1)).toBe(0);
    expect(place("hud[playerid]", 0)).toBe(-1);
    expect(place("gLogo")).toBe(-1);
  });
});

describe("toPawnLine", () => {
  const line = (source: string): string => toPawnLine(source, tokenize(source).tokens);

  it("should write what stands on one line as it is, with its spaces", () => {
    expect(line("hud [ playerid ] [ 3 ]")).toBe("hud [ playerid ] [ 3 ]");
  });

  it("should put what runs over lines, or has a comment or a tab in it, on one line, and keep two words apart", () => {
    expect(line("hud[playerid]\n\t[3]")).toBe("hud[playerid][3]");
    expect(line("hud[ /* the clock */ 3]")).toBe("hud[3]");
    expect(line("hud[sizeof\n  names]")).toBe("hud[sizeof names]");
    expect(line("hud[a / b]")).toBe("hud[a / b]");
    expect(line("PlayerText:\thud\t\t[MAX_PLAYERS]")).toBe("PlayerText:hud[MAX_PLAYERS]");
    expect(line("hud[i\t- -1]")).toBe("hud[i- -1]");
  });
});

describe("what the code keeps a TextDraw in", () => {
  it("should be its handle, the player it is created for and the declaration of the variable", () => {
    expect(read("new Text:gLogo;\nnew PlayerText:cardTD[MAX_PLAYERS][12];\ngLogo = TextDrawCreate(1.0, 2.0, \"A\");\ncardTD[playerid][0] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"B\");")).toEqual([
      { handle: "gLogo", player: null, setter: null, players: [], declaration: "new Text:gLogo", turn: 0, isCopy: false, array: null },
      { handle: "cardTD[playerid][0]", player: "playerid", setter: null, players: [0], declaration: "new PlayerText:cardTD[MAX_PLAYERS][12]", turn: 0, isCopy: false, array: { place: 0, size: 12, taken: [] } },
    ]);
  });

  it("should keep the spaces of a handle and leave out the line breaks and the comments in it", () => {
    expect(first("card [ playerid ] [ 0 ] = CreatePlayerTextDraw ( playerid, 1.0, 2.0, \"A\" );")?.handle).toBe("card [ playerid ] [ 0 ]");
    expect(first("card[playerid] /* one */\n\t[0] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");")?.handle).toBe("card[playerid][0]");
  });

  it("should count the TextDraws that are created in one variable", () => {
    expect(read("A() { td = TextDrawCreate(1.0, 2.0, \"A\"); }\nB() { td = TextDrawCreate(1.0, 2.0, \"B\"); }\nC() { other = TextDrawCreate(1.0, 2.0, \"C\"); }").map(home => home.turn)).toEqual([0, 1, 0]);
    expect(read("A(playerid) { td[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\"); }\nB(id) { td[id] = CreatePlayerTextDraw(id, 1.0, 2.0, \"B\"); }").map(home => home.turn)).toEqual([0, 1]);
  });

  it("should tell the player it is set for in the function that creates it, where that is written another way", () => {
    expect(first("td = CreatePlayerTextDraw(0, 1.0, 2.0, \"A\");\nPlayerTextDrawFont(playerid, td, 2);")).toMatchObject({ player: "0", setter: "playerid" });
    expect(first("A(playerid) { td[playerid] = CreatePlayerTextDraw(0, 1.0, 2.0, \"A\"); }\nB(id) { PlayerTextDrawFont(id, td[id], 2); }")).toMatchObject({ player: "0", setter: "playerid", players: [0] });
    expect(first("td = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");\nPlayerTextDrawFont(playerid, td, 2);")).toMatchObject({ player: "playerid", setter: null });
    expect(first("A(playerid) { td = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\"); }\nB(id) { PlayerTextDrawFont(id, td, 2); }")).toMatchObject({ player: "playerid", setter: null });
    expect(first("td = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");\nfor (new i; i < 5; i++) PlayerTextDrawShow(i, td);")).toMatchObject({ player: "playerid", setter: null });
  });

  it("should not take one it is set for in a loop behind the setters for the one it is set for", () => {
    const source = "td[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");\nPlayerTextDrawFont(playerid, td[playerid], 2);\nfor (new i; i < 5; i++) PlayerTextDrawColor(i, td[i], 5);";

    expect(first(source)).toMatchObject({ player: "playerid", setter: null });
    expect(first(source.replace("PlayerTextDrawColor(i, td[i], 5)", "PlayerTextDrawFont(i, td[i], 3)").replace("playerid, td[playerid], 2", "id, td[id], 2"))).toMatchObject({ player: "playerid", setter: "id" });
  });

  describe("its declaration", () => {
    it("should be a statement of its own, whatever stands beside it in the code", () => {
      const source = "static stock\n\tText:a, // one\n\tText:b[2],\n\tc;\na = TextDrawCreate(1.0, 2.0, \"A\");\nb[0] = TextDrawCreate(1.0, 2.0, \"B\");\nc = TextDrawCreate(1.0, 2.0, \"C\");";

      expect(read(source).map(home => home.declaration)).toEqual(["static stock Text:a", "static stock Text:b[2]", "static stock c"]);
    });

    it("should have the tag of a variable that is called what its tag is", () => {
      expect(first("new Text:Text;\nText = TextDrawCreate(1.0, 2.0, \"a\");")?.declaration).toBe("new Text:Text");
      expect(first("new a, Text:Text[2] = { Text:INVALID_TEXT_DRAW, ... };\nText[1] = TextDrawCreate(1.0, 2.0, \"a\");")?.declaration).toBe("new Text:Text[2] = { Text:INVALID_TEXT_DRAW, ... }");
      expect(first("new PlayerText:PlayerText[MAX_PLAYERS];\nPlayerText[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"a\");")?.declaration).toBe("new PlayerText:PlayerText[MAX_PLAYERS]");
    });

    it("should have what a variable of the whole code is given, on the lines the code has it on", () => {
      const given = (source: string): string | null | undefined => first(`${source}\nMake() { a[0] = TextDrawCreate(1.0, 2.0, "A"); }`)?.declaration;

      expect(given("new Text:a[2] = {Text:INVALID_TEXT_DRAW, ...}, b;")).toBe("new Text:a[2] = {Text:INVALID_TEXT_DRAW, ...}");
      expect(given("static\tText:a[2]\t= Text:INVALID_TEXT_DRAW;")).toBe("static Text:a[2] = Text:INVALID_TEXT_DRAW");
      expect(given("new Text:a[2] =\n{\n\tText:-1, // the clock\n\tText:- -1\n};")).toBe("new Text:a[2] =\n{\n\tText:-1,\n\tText:- -1\n}");
      expect(given("new Text:a[] = {Text:0, Text:0}\nnew b\n")).toBe("new Text:a[] = {Text:0, Text:0}");
      expect(given("new Text:a[2] = Text:FIRST +\n1\nnew b")).toBe("new Text:a[2] = Text:FIRST +\n1");
    });

    it("should be without what a variable of a function is given, or one that is declared with its create, unless that tells its places", () => {
      expect(first("new Text:a = TextDrawCreate(1.0, 2.0, \"A\");")?.declaration).toBe("new Text:a");
      expect(first("Make() { new Text:a = other; a = TextDrawCreate(1.0, 2.0, \"A\"); }")?.declaration).toBe("new Text:a");
      expect(first("Make() { static Text:a = Text:-1; a = TextDrawCreate(1.0, 2.0, \"A\"); }")?.declaration).toBe("static Text:a = Text:-1");
      expect(first("Make() { new Text:a[] = {Text:0, Text:0}; a[1] = TextDrawCreate(1.0, 2.0, \"A\"); }")?.declaration).toBe("new Text:a[] = {Text:0, Text:0}");
    });

    it("should be the one of the function that creates it, and of the whole code where that has none", () => {
      const source = [
        "A() { new Text:td; td = TextDrawCreate(1.0, 2.0, \"A\"); { new Text:td[3]; td[2] = TextDrawCreate(1.0, 2.0, \"B\"); } td = TextDrawCreate(1.0, 2.0, \"C\"); }",
        "B(playerid) { new PlayerText:td; td = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"D\"); }",
        "C(playerid) { td[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"E\"); }",
        "static PlayerText:td[MAX_PLAYERS];",
      ].join("\n");

      expect(read(source).map(home => home.declaration)).toEqual(["new Text:td", "new Text:td[3]", "new Text:td", "new PlayerText:td", "static PlayerText:td[MAX_PLAYERS]"]);
      expect(first("A() { new Text:td; }\nB() { td = TextDrawCreate(1.0, 2.0, \"A\"); }")?.declaration).toBeNull();
    });

    it("should be the one whose places the handle names, where an #if leaves the code with two", () => {
      expect(first("#if defined HUD_NEW\n\tnew Text:td[2];\n#else\n\tnew Text:td;\n#endif\ntd = TextDrawCreate(1.0, 2.0, \"A\");")?.declaration).toBe("new Text:td");
    });

    it("should be nothing for a variable the code does not declare", () => {
      expect(first("a[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");")?.declaration).toBeNull();
    });
  });

  describe("the places of its array", () => {
    it("should be counted with the names the code gives values to", () => {
      const source = "#define HUD_SIZE (2 * 4)\nenum { CLOCK, MONEY }\nnew Text:hud[HUD_SIZE];\nhud[MONEY] = TextDrawCreate(1.0, 2.0, \"A\");";

      expect(first(source)?.array).toEqual({ place: 1, size: 8, taken: [] });
    });

    it("should be told by the index that is not the player, wherever it stands", () => {
      expect(first("new PlayerText:hud[4][MAX_PLAYERS];\nhud[2][playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");")?.array).toEqual({ place: 2, size: 4, taken: [] });
    });

    it("should be told where the player it is created for is the same number as its place", () => {
      expect(first("new PlayerText:hud[MAX_PLAYERS][4];\nhud[playerid][0] = CreatePlayerTextDraw(0, 1.0, 2.0, \"A\");\nPlayerTextDrawFont(playerid, hud[playerid][0], 2);")).toMatchObject({ player: "0", setter: "playerid", players: [0], array: { place: 0, size: 4, taken: [] } });
    });

    it("should leave out the ones the code names for something else than a TextDraw that was read", () => {
      const source = [
        "new PlayerText:hud[MAX_PLAYERS][9];",
        "hud[playerid][0] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");",
        "hud[playerid][1] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"B\");",
        "hud[playerid][7] = MakeButton(playerid, 1.0, 2.0);",
        "PlayerTextDrawSetString(other, hud[other][3], \"C\");",
        "PlayerTextDrawSetString(playerid, hud[playerid][1], \"D\");",
        "for (new i; i < 9; i++) PlayerTextDrawShow(playerid, hud[playerid][i]);",
      ].join("\n");

      expect(read(source).map(home => home.array)).toEqual([{ place: 0, size: 9, taken: [3, 7] }, { place: 1, size: 9, taken: [3, 7] }]);
    });

    it("should be those of one row alone where an array has rows", () => {
      const source = "new Text:grid[2][5];\ngrid[0][0] = TextDrawCreate(1.0, 2.0, \"A\");\ngrid[1][0] = TextDrawCreate(1.0, 2.0, \"B\");\nTextDrawShowForAll(grid[1][4]);";

      expect(read(source).map(home => home.array?.taken)).toEqual([[], [4]]);
    });

    it("should be unknown where the code fills the array at a place it only knows while it runs", () => {
      expect(read("new Text:hud[9];\nhud[0] = TextDrawCreate(1.0, 2.0, \"A\");\nfor (new i = 1; i < 5; i++) hud[i] = TextDrawCreate(1.0, 2.0, \"B\");").map(home => home.array)).toEqual([null, null]);
      expect(first("new Text:hud[9];\nhud[0] = TextDrawCreate(1.0, 2.0, \"A\");\nhud[count++] = MakeButton(1.0, 2.0);")?.array).toBeNull();
      expect(first("new Text:hud[9];\nhud[0] = TextDrawCreate(1.0, 2.0, \"A\");\nfor (new i; i < 9; i++) hud[i] = Text:INVALID_TEXT_DRAW;")?.array).toEqual({ place: 0, size: 9, taken: [] });
    });

    it("should be unknown where the code does not tell how many there are, or where the array holds other things too", () => {
      expect(first("new Text:hud[HUD_SIZE];\nhud[0] = TextDrawCreate(1.0, 2.0, \"A\");")?.array).toBeNull();
      expect(first("new Text:hud[] = {Text:0, Text:0};\nhud[0] = TextDrawCreate(1.0, 2.0, \"A\");")?.array).toBeNull();
      expect(first("hud[0] = TextDrawCreate(1.0, 2.0, \"A\");")?.array).toBeNull();
      expect(first("enum E_INFO { iMoney, Text:iDraw, iName[24] }\nnew Info[E_INFO];\nInfo[iDraw] = TextDrawCreate(1.0, 2.0, \"A\");")?.array).toBeNull();
      expect(first("new Text:td[MAX_PLAYERS];\ntd[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");")?.array).toBeNull();
    });
  });
});
