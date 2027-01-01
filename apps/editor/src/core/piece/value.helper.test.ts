import type { TPieceValue } from "@satd/model";

import { redoLabel, undoLabel } from "@satd/history";
import { EPieceKind } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { nest } from "../../test/groups.ts";
import { editPiece, putPiece, readSaid, readTextDraw } from "../../test/pieces.ts";
import { PIECE_FIELDS } from "../consts/piece-fields.const.ts";
import { isMixed } from "../properties/mixed.helper.ts";
import { readPieces } from "./read.helper.ts";
import { changePieces, editPieces, getChoiceTitle, getMainColorKey, getSharedValue, listPieceFields, toStepped, toValueEdit, updatePieces } from "./value.helper.ts";



/**
 * @description
 * Find a setting of a kind by its name
 *
 * @param kind - The kind
 * @param key - The setting
 * @returns The field
 */
function field(kind: keyof typeof PIECE_FIELDS, key: string): (typeof PIECE_FIELDS)[typeof kind][number] {
  return PIECE_FIELDS[kind].find(({ setting }) => setting.key === key)!;
}

/**
 * @description
 * List what is offered for what is selected
 *
 * @returns The titles
 */
function titles(): ReadonlyArray<string> {
  return listPieceFields(readPieces()).map(({ title }) => title);
}

describe("what is set on something ready-made", () => {
  it("should be the settings of its kind, in their order and by the words people have for them", () => {
    const listed = Object.fromEntries(Object.entries(PIECE_FIELDS).map(([kind, fields]) => [kind, fields.map(({ title }) => title)]));

    expect(listed).toEqual({
      panel: ["Color", "Corner"],
      button: ["Text", "Text color", "Color", "Corner"],
      frame: ["Color", "Thickness"],
      gradient: ["From", "To", "Direction", "Steps"],
      bar: ["Full", "Color", "Background", "Border", "Direction"],
      radial: ["Full", "Dots", "Thickness", "Color", "Background", "Middle", "Text", "Own text", "Text color"],
      window: ["Title", "Title color", "Bar color", "Bar height", "Color", "Corner"],
    });
    expect(["corner", "text"].map(key => field(EPieceKind.BUTTON, key).action)).toEqual(["Change corner", "Edit text"]);
  });

  it("should leave out the text of a ring that says how full it is, and the color of one that says nothing", () => {
    editPiece(EPieceKind.RADIAL);
    expect(titles()).not.toContain("Own text");

    changePieces(field(EPieceKind.RADIAL, "text-kind"), () => "own");
    expect(titles().slice(-3)).toEqual(["Text", "Own text", "Text color"]);
    expect(readTextDraw("radial_label").text).toBe("60%");

    changePieces(field(EPieceKind.RADIAL, "text-kind"), () => "none");
    expect(titles().slice(-2)).toEqual(["Middle", "Text"]);
  });

  it("should be one step each, which lays it out anew and keeps it selected with every part that comes and goes", () => {
    editPiece(EPieceKind.BUTTON);
    changePieces(field(EPieceKind.BUTTON, "corner"), () => 0);

    const { history, selectedGroups, selection } = useDocumentStore.getState();

    expect([undoLabel(history), selectedGroups, selection]).toEqual(["Change corner", ["button"], ["button_fill", "button_label"]]);

    changePieces(field(EPieceKind.BUTTON, "corner"), () => 6);
    expect(useDocumentStore.getState().selection).toHaveLength(7);

    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();
    expect(redoLabel(useDocumentStore.getState().history)).toBe("Change corner");
    expect(readSaid().values.corner).toBe(6);
    expect(useDocumentStore.getState().selection).toHaveLength(7);
  });

  it("should be no step where it is set to what it is, and leave alone what has no such setting", () => {
    editPiece(EPieceKind.FRAME);

    const { state } = useDocumentStore.getState().history.present;

    changePieces(field(EPieceKind.FRAME, "thickness"), () => 1);
    expect(useDocumentStore.getState().history.present.state).toBe(state);
    expect(editPieces(state, ["frame"], toValueEdit(() => "corner", () => 3))).toBe(state);
    expect(editPieces(state, ["none"], toValueEdit(() => "color", () => 3))).toBe(state);
  });

  it("should be counted from where a gesture began, with a corner that goes and comes back as it was", () => {
    editPiece(EPieceKind.PANEL);

    const { beginGesture, commitGesture, history } = useDocumentStore.getState();
    const corner = field(EPieceKind.PANEL, "corner");

    beginGesture(corner.action);
    updatePieces(corner, () => 0);
    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);
    updatePieces(corner, () => 8);
    commitGesture();
    expect(useDocumentStore.getState().history.present.state.textdraws).toEqual(history.present.state.textdraws);
  });

  it("should be shared by several, or differ, and take a change together", () => {
    useDocumentStore.getState().open(putPiece(putPiece(nest(), EPieceKind.PANEL, { corner: 2 }), EPieceKind.PANEL, { corner: 9 }, { x: 300, y: 100 }));
    useDocumentStore.getState().select([], ["panel", "panel 2"]);

    const read = (key: "color" | "corner"): unknown => getSharedValue(readPieces(), key);

    expect(readPieces()).toHaveLength(2);
    expect(read("color")).toBe(0x1B2533FF);
    expect(isMixed(read("corner"))).toBe(true);

    const corner = field(EPieceKind.PANEL, "corner");

    if (corner.setting.kind === "number") {
      changePieces(corner, toStepped(corner.setting, -3));
    }

    // Each is stepped from its own, and stops at the least there is.
    expect(readPieces().map(({ piece }) => piece.values.corner)).toEqual([0, 6]);
  });

  it("should add up without noise, and stop at what a number is kept within", () => {
    const { setting } = field(EPieceKind.BAR, "full");
    const step = (from: number, delta: number): TPieceValue | null => setting.kind === "number" ? toStepped(setting, delta)(from) : null;

    expect([step(0.2, 0.1), step(95, 10), step(5, -10)]).toEqual([0.3, 100, 0]);
  });

  it("should have one color it is painted with, and a word for each of a few values", () => {
    expect([EPieceKind.BUTTON, EPieceKind.GRADIENT, EPieceKind.RADIAL].map(getMainColorKey)).toEqual(["color", "from", "color"]);
    expect([24, "smooth", "across", "own"].map(getChoiceTitle)).toEqual(["24", "Smooth", "Across", "Own"]);
  });
});
