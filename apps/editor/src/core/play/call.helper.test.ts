import type { ITextDraw } from "@satd/model";

import type { IExportSettings } from "../types/export.type.ts";

import { createDocument, createTextDraw, EPieceKind, EPieceSetting, EScope } from "@satd/model";
import { ELineEnding, EPawnTarget, EVariableShape } from "@satd/pawn";
import { createPrefab } from "@satd/prefab";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { nest } from "../../test/groups.ts";
import { SHOP } from "../../test/palettes.ts";
import { putPiece } from "../../test/pieces.ts";
import { editCopies, knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { DEFAULT_EXPORT_SETTINGS } from "../consts/export.const.ts";
import { readScript } from "../export/live.helper.ts";
import { readCalled, writeClickCall } from "./call.helper.ts";



const BUY = createTextDraw({ id: "buy", name: "Buy", text: "Buy = TextDrawCreate(1)" });
const SELL = createTextDraw({ id: "sell", name: "Sell", text: "Sell" });
const MINE = createTextDraw({ id: "mine", name: "Mine", text: "Mine", scope: EScope.PLAYER });
const SCREEN = { textdraws: [MINE, BUY, SELL], groups: [], palettes: [] };

/**
 * @description
 * Write the callback for a click, in code with some options
 *
 * @param textdraw - The TextDraw that is clicked
 * @param pawn - The options that differ from those of a new project
 * @returns The callback
 */
function call(textdraw: ITextDraw, pawn: Partial<IExportSettings["pawn"]> = {}): string {
  return writeClickCall(textdraw, SCREEN, { ...DEFAULT_EXPORT_SETTINGS, pawn: { ...DEFAULT_EXPORT_SETTINGS.pawn, ...pawn } });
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

    expect(writeClickCall(taken, { textdraws: [taken], groups: [], palettes: [] }, DEFAULT_EXPORT_SETTINGS)).toBe("OnPlayerClickTextDraw(playerid, Text:TextDrawShowForAll_)");
  });

  it("should write the code once for as long as nothing of it changes", () => {
    const called = readCalled(SCREEN, DEFAULT_EXPORT_SETTINGS);

    expect(readCalled({ ...SCREEN }, { ...DEFAULT_EXPORT_SETTINGS })).toBe(called);

    for (const other of [{ textdraws: [...SCREEN.textdraws] }, { palettes: [SHOP] }, { groups: [{ id: "shop", name: "Shop", group: null }] }]) {
      const before = readCalled(SCREEN, DEFAULT_EXPORT_SETTINGS);

      expect(readCalled({ ...SCREEN, ...other }, DEFAULT_EXPORT_SETTINGS)).not.toBe(before);
    }
  });

  it("should have other names once the prefab of a copy is known, whose ring has an array of its own in the code then, and once that is gone", () => {
    const ring = putPiece(nest(), EPieceKind.RADIAL, { [EPieceSetting.DOTS]: 8 });
    const grouped = { ...ring, groups: [{ id: "dial", name: "Dial", group: null }, ...ring.groups.map(group => ({ ...group, group: "dial" }))] };
    const dial = { ...makePrefab(), ...createPrefab(grouped, "dial", { id: "dial", name: "Dial", now: 1000 }) };
    const document = editCopies(nest(), dial, 0);
    const readStep = (): string | undefined => readCalled(document, DEFAULT_EXPORT_SETTINGS).handles.get("radial_step_3");

    usePrefabStore.setState({ prefabs: [] });
    expect(readStep()).toBe("radial_step_3");
    knowPrefabs(dial);
    expect(readStep()).toBe("radial_step[2]");
    usePrefabStore.getState().forget("dial");
    expect(readStep()).toBe("radial_step_3");
  });

  it.each(Object.values(EVariableShape))("should name everything as the code that is copied does, with a ring in it whose steps have an array of their own (%s)", (variables) => {
    const ring = putPiece(createDocument({ name: "Shop", textdraws: [BUY] }), EPieceKind.RADIAL, { [EPieceSetting.DOTS]: 8 });
    const document = { ...ring, textdraws: [...ring.textdraws, SELL] };

    useDocumentStore.getState().open(document);
    useExportStore.getState().setPawn({ variables });

    const { code } = readScript();
    const lines = code.split("\n");
    const { handles } = readCalled(document, useExportStore.getState().settings);

    expect(handles.size).toBe(document.textdraws.length);
    expect(handles.get("radial_step_3")).toBe("radial_step[2]");

    for (const [index, { id }] of document.textdraws.entries()) {
      expect(lines.filter(line => line.includes(" = TextDrawCreate("))[index]).toContain(`${handles.get(id)} = TextDrawCreate(`);
    }
  });
});
