import type { ITextDraw, TTextDrawInit } from "@satd/model";

import type { IPawnHome } from "../../src/types/home.type.ts";

import { createTextDraw, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EPawnIssueCode } from "../../src/enums/issue-code.enum.ts";
import { importPawn } from "../../src/helpers/import.helper.ts";
import { listNames, placeTextDraws, withPlayer } from "../../src/helpers/placement.helper.ts";



/**
 * @description
 * What a script and a design of its TextDraws are
 */
interface IDesign {

  /**
   * @description
   * The TextDraws of the script
   */
  readonly textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * What the script keeps them in
   */
  readonly homes: Record<string, IPawnHome>;
}

/**
 * @description
 * Read a script
 *
 * @param source - The code
 * @param idPrefix - What the ids of its TextDraws start with
 * @returns Its TextDraws and what it keeps them in
 */
function read(source: string, idPrefix: string = "t"): IDesign {
  const { textdraws } = importPawn(source, { idPrefix });

  return { textdraws: textdraws.map(({ textdraw }) => textdraw), homes: Object.fromEntries(textdraws.map(({ home, textdraw }) => [textdraw.id, home])) };
}

/**
 * @description
 * Make a TextDraw that is in no script, named after its id
 *
 * @param id - The id and the name
 * @param init - Whatever differs from the defaults
 * @returns The TextDraw
 */
function make(id: string, init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id, name: id, ...init });
}

/**
 * @description
 * Place the TextDraws of a design, and list the handle of each with what is told of it
 *
 * @param design - The TextDraws
 * @param homes - What scripts keep them in
 * @param reserved - The names no variable may take
 * @returns The handle and the message of each, or null where nothing is told
 */
function place(design: ReadonlyArray<ITextDraw>, homes: Record<string, IPawnHome>, reserved: ReadonlyArray<string> = []): Array<readonly [handle: string | undefined, message: string | null]> {
  const { issues, placements } = placeTextDraws(design, homes, reserved);

  return design.map(({ id }) => [placements.get(id)?.handle, issues.find(issue => issue.textdrawId === id)?.message ?? null]);
}

const HUD = "new PlayerText:hud[MAX_PLAYERS][4];\nhud[playerid][0] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");\nhud[playerid][1] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"B\");";

describe("withPlayer", () => {
  it("should write the indexes that are the player another way, and nothing else", () => {
    expect(withPlayer("hud[ id ][id + 1][id]", [0, 2], () => "playerid")).toBe("hud[ playerid ][id + 1][playerid]");
    expect(withPlayer("hud[0][0]", [0], () => "playerid")).toBe("hud[playerid][0]");
    expect(withPlayer("hud[id][3]", [0], player => `${player}2`)).toBe("hud[id2][3]");
    expect(withPlayer("id", [], () => "playerid")).toBe("id");
  });

  it("should leave what is no handle as it is", () => {
    expect(withPlayer("hud[id", [0], () => "playerid")).toBe("hud[id");
  });
});

describe("listNames", () => {
  it("should list the names, and no word of the language, number, text or tag", () => {
    expect(listNames("new PlayerText:hud[MAX_PLAYERS][E_HUD]")).toEqual(["hud", "MAX_PLAYERS", "E_HUD"]);
    expect(listNames("\"%d of all\", Float:score + 4.0")).toEqual(["score"]);
    expect(listNames("isOn ? COLOR_ON : COLOR_OFF")).toEqual(["isOn", "COLOR_ON", "COLOR_OFF"]);
    expect(listNames("true, _, sizeof name // a comment")).toEqual(["name"]);
  });
});

describe("placeTextDraws", () => {
  it("should leave each TextDraw where the script has it, whatever it is called since and wherever it lies in the design", () => {
    const { homes, textdraws } = read(`new Text:gLogo;\n${HUD}\ngLogo = TextDrawCreate(1.0, 2.0, "C");`);
    const design = textdraws.map(textdraw => ({ ...textdraw, name: `my ${textdraw.id}` })).reverse();

    expect(place(design, homes)).toEqual([["gLogo", null], ["hud[playerid][1]", null], ["hud[playerid][0]", null]]);
    expect(placeTextDraws(design, homes, []).placements.get("t1")).toEqual({
      textdrawId: "t1",
      variable: "hud",
      handle: "hud[playerid][0]",
      player: "playerid",
      setter: null,
      players: [0],
      declaration: "new PlayerText:hud[MAX_PLAYERS][4]",
    });
  });

  it("should keep one that was added in the next free place of the array of the one before it, until the array is full", () => {
    const { homes, textdraws } = read(HUD);
    const added = ["a", "b", "c"].map(id => make(id, { scope: EScope.PLAYER }));

    expect(place([...textdraws, ...added], homes).slice(2)).toEqual([
      ["hud[playerid][2]", "It is not in the script. It is kept in hud[playerid][2], the next free place of the array."],
      ["hud[playerid][3]", "It is not in the script. It is kept in hud[playerid][3], the next free place of the array."],
      ["c[playerid]", "All 4 places of hud are taken, so it has a variable of its own, c."],
    ]);
    expect(placeTextDraws([...textdraws, ...added], homes, []).issues.map(issue => issue.code)).toEqual([EPawnIssueCode.ADDED_TEXTDRAW, EPawnIssueCode.ADDED_TEXTDRAW, EPawnIssueCode.ARRAY_FULL]);
  });

  it("should take a place between others only once there is none after them, and none the script has another use for", () => {
    const { homes, textdraws } = read("new Text:td[5];\ntd[0] = TextDrawCreate(1.0, 2.0, \"A\");\ntd[1] = TextDrawCreate(1.0, 2.0, \"B\");\ntd[3] = TextDrawCreate(1.0, 2.0, \"C\");\nTextDrawSetString(td[2], \"D\");");
    const [first, , last] = textdraws;

    expect(place([...textdraws, make("a"), make("b")], homes).slice(3)).toEqual([
      ["td[4]", "It is not in the script. It is kept in td[4], the next free place of the array."],
      ["b", "All 5 places of td are taken, so it has a variable of its own, b."],
    ]);
    expect(place([first ?? make("x"), last ?? make("y"), make("a"), make("b")], homes).slice(2)).toEqual([
      ["td[4]", expect.stringContaining("the next free place")],
      ["td[1]", "It is not in the script. It is kept in td[1], a free place of the array."],
    ]);
  });

  it("should go by the array of the nearest one of the same scope: the last before it, or the first after it", () => {
    const { homes, textdraws } = read("new Text:a[9], Text:b[9], PlayerText:c[MAX_PLAYERS][9];\na[0] = TextDrawCreate(1.0, 2.0, \"A\");\nb[0] = TextDrawCreate(1.0, 2.0, \"B\");\nc[id][0] = CreatePlayerTextDraw(id, 1.0, 2.0, \"C\");");
    const [a, b, c] = textdraws as [ITextDraw, ITextDraw, ITextDraw];

    expect(place([make("one"), a, make("two"), c, make("three", { scope: EScope.PLAYER }), b, make("four")], homes).map(([handle]) => handle)).toEqual(["a[1]", "a[0]", "a[2]", "c[id][0]", "c[id][1]", "b[0]", "b[1]"]);
  });

  it("should give a variable of its own to one that no array is near, for the player of the ones around it", () => {
    const { homes, textdraws } = read("new Text:gLogo;\nnew PlayerText:pName[MAX_PLAYERS];\ngLogo = TextDrawCreate(1.0, 2.0, \"A\");\npName[forid] = CreatePlayerTextDraw(forid, 1.0, 2.0, \"B\");");

    expect(place([...textdraws, make("box"), make("pBox", { scope: EScope.PLAYER })], homes).slice(2)).toEqual([
      ["box", "It is not in the script. It has a variable of its own, box."],
      ["pBox[forid]", "It is not in the script. It has a variable of its own, pBox."],
    ]);
    expect(place([make("pBox", { scope: EScope.PLAYER })], read("td = CreatePlayerTextDraw(0, 1.0, 2.0, \"A\");").homes)[0]?.[0]).toBe("pBox[playerid]");
  });

  it("should give such a variable a name that neither the script nor what is reserved has", () => {
    const { homes, textdraws } = read("new Text:hud[HUD_SIZE];\nhud[CLOCK] = TextDrawCreate(1.0, 2.0, \"A\");");

    expect(place([...textdraws, ...["hud", "CLOCK", "HUD_SIZE", "Logo", "my box"].map(name => ({ ...make(name), name }))], homes, ["Logo"]).slice(1).map(([handle]) => handle)).toEqual(["hud_2", "CLOCK_2", "HUD_SIZE_2", "Logo_2", "my_box"]);
  });

  it("should not count an array whose free places the code does not tell", () => {
    const { homes, textdraws } = read("new Text:td[5];\nfor (new i; i < 5; i++) td[i] = TextDrawCreate(1.0, 2.0, \"A\");");

    expect(place([...textdraws, make("a")], homes)).toEqual([["td[i]", null], ["a", "It is not in the script. It has a variable of its own, a."]]);
  });

  describe("a copy", () => {
    const { homes, textdraws } = read(HUD);
    const [first, second] = textdraws as [ITextDraw, ITextDraw];
    const copied = { ...homes, copy: { ...homes.t1 as IPawnHome, isCopy: true } };
    const copy = { ...first, id: "copy", name: "copy" };

    it("should be kept beside the one it is a copy of, wherever it lies in the design", () => {
      expect(place([copy, first, second], copied).map(([handle]) => handle)).toEqual(["hud[playerid][2]", "hud[playerid][0]", "hud[playerid][1]"]);
      expect(place([first, second, copy], copied)[2]?.[1]).toBe("It is not in the script. It is kept in hud[playerid][2], the next free place of the array.");
    });

    it("should be in no array where the one it is a copy of is in none", () => {
      const plain = read(`new Text:gLogo;\nnew Text:td[9];\ngLogo = TextDrawCreate(1.0, 2.0, "A");\ntd[0] = TextDrawCreate(1.0, 2.0, "B");`);
      const [logo] = plain.textdraws as [ITextDraw];

      expect(place([...plain.textdraws, { ...logo, id: "copy", name: "gLogo2" }], { ...plain.homes, copy: { ...plain.homes.t1 as IPawnHome, isCopy: true } })[2]).toEqual(["gLogo2", "It is not in the script. It has a variable of its own, gLogo2."]);
    });

    it("should have its place once the other is gone, as when it was cut and pasted", () => {
      expect(place([second, copy], copied)).toEqual([["hud[playerid][1]", null], ["hud[playerid][0]", null]]);
    });
  });

  describe("one that cannot stay", () => {
    it("should be told of with its kind when that is another than the script has", () => {
      const { homes, textdraws } = read(`new Text:gLogo;\n${HUD}\ngLogo = TextDrawCreate(1.0, 2.0, "C");`);
      const [first, second, logo] = textdraws as [ITextDraw, ITextDraw, ITextDraw];

      expect(place([{ ...first, scope: EScope.GLOBAL, name: "first" }, second, { ...logo, scope: EScope.PLAYER }], homes)).toEqual([
        ["first", "It is per-player in the script, in hud[playerid][0], and global now. It has a variable of its own, first."],
        ["hud[playerid][1]", null],
        ["hud[playerid][2]", "It is global in the script, in gLogo, and per-player now. It is kept in hud[playerid][2], the next free place of the array."],
      ]);
    });

    it("should not have the name of the variable it left, which the script still has", () => {
      const { homes, textdraws } = read("new PlayerText:pLogo[MAX_PLAYERS];\npLogo[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"A\");");

      expect(place(textdraws.map(textdraw => ({ ...textdraw, scope: EScope.GLOBAL })), homes)).toEqual([["pLogo_2", "It is per-player in the script, in pLogo[playerid], and global now. It has a variable of its own, pLogo_2."]]);
    });

    it("should give way to the one before it when the same script was read twice", () => {
      const once = read(HUD, "a");
      const twice = read(HUD, "b");

      expect(place([...once.textdraws, ...twice.textdraws.map(textdraw => ({ ...textdraw, name: `${textdraw.name}_again` }))], { ...once.homes, ...twice.homes })).toEqual([
        ["hud[playerid][0]", null],
        ["hud[playerid][1]", null],
        ["hud[playerid][2]", "Another TextDraw is kept in hud[playerid][0] already. It is kept in hud[playerid][2], the next free place of the array."],
        ["hud[playerid][3]", "Another TextDraw is kept in hud[playerid][1] already. It is kept in hud[playerid][3], the next free place of the array."],
      ]);
    });

    it("should give way where two scripts declare one variable in two ways", () => {
      const one = read("new Text:td[2];\ntd[0] = TextDrawCreate(1.0, 2.0, \"A\");", "a");
      const other = read("new Text:td[9];\ntd[5] = TextDrawCreate(1.0, 2.0, \"B\");", "b");
      const { placements } = placeTextDraws([...one.textdraws, ...other.textdraws], { ...one.homes, ...other.homes }, []);

      expect([...placements.values()].map(({ declaration, handle }) => [handle, declaration])).toEqual([["td[0]", "new Text:td[2]"], ["td_5", "new Text:td_5"]]);
    });
  });

  it("should tell of a TextDraw that takes the place of another in one variable, as the script has it", () => {
    const { homes, textdraws } = read("A() { td = TextDrawCreate(1.0, 2.0, \"A\"); }\nB() { td = TextDrawCreate(1.0, 2.0, \"B\"); }");

    expect(place(textdraws, homes)).toEqual([["td", null], ["td", "The script creates another TextDraw in td before this one, which takes its place there."]]);
    expect(placeTextDraws(textdraws, homes, []).issues.map(issue => issue.code)).toEqual([EPawnIssueCode.SHARED_VARIABLE]);
  });

  it("should tell of one that takes the place of another whatever each function calls the player, but not where the two are two players", () => {
    const { homes, textdraws } = read("new PlayerText:td[MAX_PLAYERS][2];\nA(id) { td[id][0] = CreatePlayerTextDraw(id, 1.0, 2.0, \"A\"); }\nB(playerid) { td[playerid][0] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"B\"); }");
    const two = read("new PlayerText:td[MAX_PLAYERS];\ntd[0] = CreatePlayerTextDraw(0, 1.0, 2.0, \"A\");\ntd[1] = CreatePlayerTextDraw(1, 1.0, 2.0, \"B\");");

    expect(place(textdraws, homes)).toEqual([["td[id][0]", null], ["td[playerid][0]", "The script creates another TextDraw in td[playerid][0] before this one, which takes its place there."]]);
    expect(place(two.textdraws, two.homes)).toEqual([["td[0]", null], ["td[1]", null]]);
  });

  describe("two variables of one name, as two functions of a script have", () => {
    it("should be one where the code can create both in it, and be told of", () => {
      const { homes, textdraws } = read("A() { new Text:td = TextDrawCreate(1.0, 2.0, \"A\"); }\nB(playerid) { new PlayerText:td = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"B\"); }");

      expect(place(textdraws, homes)).toEqual([["td", null], ["td", "In the script it is in another td, new PlayerText:td. Only new Text:td is declared."]]);
    });

    it("should say how each is declared, and nothing where they differ in what they start with alone", () => {
      const shared = (declaration: string): string | null | undefined => {
        const one = read("new Text:td;\ntd = TextDrawCreate(1.0, 2.0, \"A\");", "a");
        const other = read(`${declaration};\nMake() { td = TextDrawCreate(1.0, 2.0, "B"); }`, "b");

        return place([...one.textdraws, ...other.textdraws], { ...one.homes, b1: { ...other.homes.b1 as IPawnHome, turn: 1 } })[1]?.[1];
      };

      expect(shared("static Text:td = Text:-1")).toBe("In the script it is in another td, static Text:td. Only new Text:td is declared.");
      expect(shared("new Text:td = Text:-1")).toBe("The script creates another TextDraw in td before this one, which takes its place there.");
    });

    it("should be two where they do not have the same places, the second for the player of its own function", () => {
      const { homes, textdraws } = read("new PlayerText:hud[MAX_PLAYERS][9];\nA(id) { new Text:td = TextDrawCreate(1.0, 2.0, \"A\"); hud[id][0] = CreatePlayerTextDraw(id, 1.0, 2.0, \"C\"); }\nB(pid) { new PlayerText:td[2]; td[1] = CreatePlayerTextDraw(pid, 1.0, 2.0, \"B\"); }");

      expect(place(textdraws, homes)).toEqual([["td", null], ["hud[id][0]", null], ["td_1[pid]", "The script has another td, and only one can be declared. It has a variable of its own, td_1."]]);
    });
  });

  describe("a variable the code does not declare", () => {
    const declare = (source: string): Array<readonly [string, string | null]> => {
      const { homes, textdraws } = read(source);
      const { placements, undeclared } = placeTextDraws(textdraws, homes, []);

      return undeclared.map(variable => [variable, [...placements.values()].find(placement => placement.variable === variable)?.declaration ?? null]);
    };

    it("should be declared as its handles tell: by player, and with as many places as they take", () => {
      expect(declare("a = TextDrawCreate(1.0, 2.0, \"A\");\nb[playerid] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"B\");\nc[2] = TextDrawCreate(1.0, 2.0, \"C\");\nc[7] = TextDrawCreate(1.0, 2.0, \"D\");\nd[3][id] = CreatePlayerTextDraw(id, 1.0, 2.0, \"E\");")).toEqual([
        ["a", "new Text:a"],
        ["b", "new PlayerText:b[MAX_PLAYERS]"],
        ["c", "new Text:c[8]"],
        ["d", "new PlayerText:d[4][MAX_PLAYERS]"],
      ]);
    });

    it("should be declared by nobody when an index of it is a name, or when its handles differ in how many they have", () => {
      expect(declare("a[i] = TextDrawCreate(1.0, 2.0, \"A\");\nb[playerid][E_CLOCK] = CreatePlayerTextDraw(playerid, 1.0, 2.0, \"B\");\nc = TextDrawCreate(1.0, 2.0, \"C\");\nc[1] = TextDrawCreate(1.0, 2.0, \"D\");")).toEqual([["a", null], ["b", null], ["c", null]]);
    });
  });

  it("should pass over what no handle can be made of, and over ids that every object has", () => {
    const { homes } = read(HUD);

    expect(place([make("a"), make("constructor")], { a: { ...homes.t1 as IPawnHome, handle: "hud[playerid" } }).map(([handle]) => handle)).toEqual(["a", "constructor"]);
    expect(placeTextDraws([], homes, [])).toEqual({ placements: new Map(), issues: [], undeclared: [] });
  });
});
