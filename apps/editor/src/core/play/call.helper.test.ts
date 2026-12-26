import type { ITextDraw } from "@satd/model";

import type { IExportSettings } from "../types/export.type.ts";

import { createTextDraw, EScope } from "@satd/model";
import { ELineEnding, EPawnTarget, EVariableShape } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { DEFAULT_EXPORT_SETTINGS } from "../consts/export.const.ts";
import { readHandles, writeClickCall, writeSelectCall } from "./call.helper.ts";



const BUY = createTextDraw({ id: "buy", name: "Buy", text: "Buy = TextDrawCreate(1)" });
const SELL = createTextDraw({ id: "sell", name: "Sell", text: "Sell" });
const MINE = createTextDraw({ id: "mine", name: "Mine", text: "Mine", scope: EScope.PLAYER });
const ALL = [MINE, BUY, SELL];

/**
 * @description
 * Write the callback for a click, in code with some options
 *
 * @param textdraw - The TextDraw that is clicked
 * @param pawn - The options that differ from those of a new project
 * @returns The callback
 */
function call(textdraw: ITextDraw, pawn: Partial<IExportSettings["pawn"]> = {}): string {
  return writeClickCall(textdraw, ALL, { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_EXPORT_SETTINGS.pawn, ...pawn } });
}

describe("what a script is told of a click", () => {
  it("should be the callback of the scope, with the variable the code keeps the TextDraw in", () => {
    expect(call(BUY)).toBe("OnPlayerClickTextDraw(playerid, Text:Buy)");
    expect(call(MINE)).toBe("OnPlayerClickPlayerTextDraw(playerid, PlayerText:Mine[playerid])");
  });

  it.each([EPawnTarget.SAMP, EPawnTarget.OPEN_MP])("should be the same for %s, inside functions and with the line ends of any system", (target) => {
    expect(call(SELL, { target, functions: true, lineEnding: ELineEnding.CRLF })).toBe("OnPlayerClickTextDraw(playerid, Text:Sell)");
  });

  it("should name the place in the array where the code has one", () => {
    const pawn = { variables: EVariableShape.ARRAY, globalArray: "Shop", playerArray: "Own" };

    expect(call(SELL, pawn)).toBe("OnPlayerClickTextDraw(playerid, Text:Shop[1])");
    expect(call(MINE, pawn)).toBe("OnPlayerClickPlayerTextDraw(playerid, PlayerText:Own[playerid][0])");
  });

  it("should have the name the code gives a TextDraw whose own is taken by an include", () => {
    const taken = createTextDraw({ id: "taken", name: "TextDrawShowForAll", text: "x" });

    expect(writeClickCall(taken, [taken], DEFAULT_EXPORT_SETTINGS)).toBe("OnPlayerClickTextDraw(playerid, Text:TextDrawShowForAll_)");
  });

  it("should write the code once for as long as nothing of it changes", () => {
    const handles = readHandles(ALL, DEFAULT_EXPORT_SETTINGS);

    expect(readHandles(ALL, { ...DEFAULT_EXPORT_SETTINGS })).toBe(handles);
    expect(readHandles([...ALL], DEFAULT_EXPORT_SETTINGS)).not.toBe(handles);
  });
});

describe("the line that starts the selection", () => {
  it("should have the color as a script writes one, alpha included", () => {
    expect(writeSelectCall(0xFFD166FF)).toBe("SelectTextDraw(playerid, 0xFFD166FF);");
    expect(writeSelectCall(0x00000080)).toBe("SelectTextDraw(playerid, 0x00000080);");
  });
});
