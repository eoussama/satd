import type { ITextDraw, TTextDrawInit } from "@satd/model";

import { createTextDraw, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EColorStyle, EPawnIssueCode, EPawnTarget, EVariableShape } from "../../src/enums/index.ts";
import { exportPawn, importPawn } from "../../src/helpers/index.ts";



/**
 * @description
 * Make a TextDraw that is called by its id
 *
 * @param id - The id
 * @param init - Whatever differs from a plain one
 * @returns The TextDraw
 */
function make(id: string, init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id, name: id, ...init });
}

/**
 * @description
 * Write the functions a gamemode calls
 *
 * @param textdraws - The TextDraws of the screen
 * @param options - How the code is written, beside its functions
 * @returns The code from the first of them on
 */
function write(textdraws: ReadonlyArray<ITextDraw>, options: Parameters<typeof exportPawn>[1] = {}): string {
  const { code } = exportPawn(textdraws, { functions: true, functionName: "Shop", gamemode: true, hoverColor: 0x6B8C32FF, comments: false, ...options });
  const start = code.indexOf("stock ShowShop(");

  return start < 0 ? "" : code.slice(start);
}

describe("the functions a gamemode calls", () => {
  it("should show a screen with no call before it, and hide it, with what each player has taken away again", () => {
    expect(write([make("back"), make("money", { scope: EScope.PLAYER })])).toBe([
      "stock ShowShop(playerid)",
      "{",
      "\tif (GetPVarInt(playerid, \"ShowShop\") == MadeShop)",
      "\t{",
      "\t\treturn 0;",
      "\t}",
      "",
      "\tif (MadeShop == -1)",
      "\t{",
      "\t\tMadeShop = GetTickCount();",
      "\t\tCreateGlobalShop();",
      "\t}",
      "",
      "\tSetPVarInt(playerid, \"ShowShop\", MadeShop);",
      "\tShowGlobalShop(playerid);",
      "\tCreatePlayerShop(playerid);",
      "\tShowPlayerShop(playerid);",
      "\treturn 1;",
      "}",
      "",
      "stock HideShop(playerid)",
      "{",
      "\tif (GetPVarInt(playerid, \"ShowShop\") != MadeShop)",
      "\t{",
      "\t\treturn 0;",
      "\t}",
      "",
      "\tDeletePVar(playerid, \"ShowShop\");",
      "\tHideGlobalShop(playerid);",
      "\tPlayerTextDrawDestroy(playerid, money[playerid]);",
      "\treturn 1;",
      "}",
      "",
    ].join("\n"));
  });

  it("should call nothing of a scope the screen has no TextDraw of", () => {
    const [global, owned] = [write([make("back")]), write([make("money", { scope: EScope.PLAYER })])];

    expect(global).not.toMatch(/PlayerShop|PlayerTextDrawDestroy/);
    expect(owned).not.toMatch(/GlobalShop/);
    expect(owned).toContain("CreatePlayerShop(playerid);");
  });

  it("should have a place for each click where something can be clicked, and go away with the Escape key", () => {
    const code = write([make("buy", { selectable: true }), make("title"), make("slot", { scope: EScope.PLAYER, selectable: true })]);

    expect(code).toContain("\tSelectTextDraw(playerid, 0x6B8C32FF);\n");
    expect(code).toContain("\tCancelSelectTextDraw(playerid);\n");
    expect(code).toContain("stock ClickShop(playerid, Text:clickedid)\n");
    expect(code).toContain("\n\n\t\tHideShop(playerid);\n\t\treturn 0;\n\t}\n");
    expect(code).toContain("\tif (clickedid == buy)\n\t{\n\t\tSendClientMessage(playerid, -1, \"buy\");\n\t\treturn 1;\n\t}\n");
    expect(code).toContain("stock ClickPlayerShop(playerid, PlayerText:playertextid)\n");
    expect(code).toContain("\tif (playertextid == slot[playerid])\n");
    expect(code).not.toContain("title)");
  });

  it("should not take it for the Escape key that hiding another screen takes the pointer away, and have the pointer back", () => {
    const code = write([make("buy", { selectable: true })]);

    expect(code).toContain("\tSetPVarInt(playerid, \"PointerTaken\", GetTickCount() + GetPlayerPing(playerid) + 500);\n\tCancelSelectTextDraw(playerid);\n");
    expect(code).toContain([
      "\tif (clickedid == Text:INVALID_TEXT_DRAW)",
      "\t{",
      "\t\tif (GetPVarInt(playerid, \"PointerTaken\") != 0 && GetPVarInt(playerid, \"PointerTaken\") - GetTickCount() > 0)",
      "\t\t{",
      "\t\t\tSelectTextDraw(playerid, 0x6B8C32FF);",
      "\t\t\treturn 1;",
      "\t\t}",
      "",
      "\t\tHideShop(playerid);",
      "\t\treturn 0;",
      "\t}",
      "",
    ].join("\n"));
  });

  it("should be told of the Escape key where only what a player has of their own can be clicked", () => {
    const code = write([make("slot", { scope: EScope.PLAYER, selectable: true })]);

    expect(code).toContain("stock ClickShop(playerid, Text:clickedid)\n");
    expect(code).toContain("stock ClickPlayerShop(");
  });

  it("should ask for no click where nothing can be clicked", () => {
    expect(write([make("back")])).not.toMatch(/Click|Select/);
  });

  it("should say what each is for where comments are written", () => {
    const { code } = exportPawn([make("buy", { selectable: true })], { functions: true, functionName: "Shop", gamemode: true });

    expect(code).toContain("// Shows it to a player. Nothing has to be called before.\nstock ShowShop(playerid)");
    expect(code).toContain("// What a click does. Call it in OnPlayerClickTextDraw: if (ClickShop(playerid, clickedid)) return 1;\nstock ClickShop(");
    expect(code).toContain("\t\t// The Escape key. Another screen that shows is asked too, and has the pointer back\n");
    expect(exportPawn([make("buy", { selectable: true })], { functions: true, functionName: "Shop", gamemode: true, comments: false }).code).not.toContain("//");
  });

  it("should be the same for either server, with the color as the rest of the code has it", () => {
    const textdraws = [make("buy", { selectable: true }), make("money", { scope: EScope.PLAYER })];

    expect(write(textdraws, { target: EPawnTarget.SAMP })).toBe(write(textdraws));
    expect(write(textdraws, { colorStyle: EColorStyle.DECIMAL })).toContain("SelectTextDraw(playerid, 1804350207);");
  });

  it("should go by the places of an array where the TextDraws are in one", () => {
    const code = write([make("buy", { selectable: true }), make("money", { scope: EScope.PLAYER })], { variables: EVariableShape.ARRAY, globalArray: "gShop", playerArray: "pShop" });

    expect(code).toContain("if (clickedid == gShop[0])");
    expect(code).toContain("PlayerTextDrawDestroy(playerid, pShop[playerid][0]);");
  });

  it("should give way to a variable that is called like one of them, and to nothing else", () => {
    const { code } = exportPawn([make("ShowShop"), make("HideShop", { selectable: true })], { functions: true, functionName: "Shop", gamemode: true });
    const names = [...code.matchAll(/^(?:stock|new Text:)\s*(\w+)/gm)].map(([, name]) => name);

    expect(new Set(names).size).toBe(names.length);
  });

  it("should be there only when it is asked for, in functions, and for a screen with something on it", () => {
    const textdraws = [make("back")];

    expect(write(textdraws, { gamemode: false })).toBe("");
    expect(write(textdraws, { functions: false })).toBe("");
    expect(write([])).toBe("");
  });

  it("should call no TextDraw as what its functions call something of their own, which would hide it", () => {
    const code = write([make("clickedid", { selectable: true }), make("playertextid", { selectable: true, scope: EScope.PLAYER })]);

    expect(code).not.toContain("if (clickedid == clickedid)");
    expect(code).not.toContain("if (playertextid == playertextid[");
    expect(code).toContain("if (clickedid == clickedid_2)");
  });

  it("should be left out of a script that creates what is the same for everybody for each player, which is told", () => {
    const { textdraws } = importPawn("new Text:gBack[MAX_PLAYERS];\ngBack[playerid] = TextDrawCreate(1.0, 2.0, \"A\");");
    const { code, issues } = exportPawn(textdraws.map(({ textdraw }) => textdraw), {
      functions: true,
      functionName: "Shop",
      gamemode: true,
      variables: EVariableShape.SCRIPT,
      homes: Object.fromEntries(textdraws.map(({ home, textdraw }) => [textdraw.id, home])),
    });

    expect(code).toContain("stock CreateGlobalShop(playerid)");
    expect(code).not.toContain("stock ShowShop(");
    expect(issues.map(({ code: kind }) => kind)).toEqual([EPawnIssueCode.NO_GAMEMODE]);
  });
});
