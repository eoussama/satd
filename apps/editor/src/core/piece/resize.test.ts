import type { THandle } from "@satd/snap";

import { EPieceKind } from "@satd/model";
import { listByHand } from "@satd/prefab";
import { EDirection, EHandle } from "@satd/snap";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { nest } from "../../test/groups.ts";
import { editPiece, putPiece, readSaid, readTextDraw } from "../../test/pieces.ts";
import { findCommand, runCommand } from "../commands/command.helper.ts";
import { nudgeSelection } from "../commands/nudge.helper.ts";
import { resizeSelection } from "../commands/resize.helper.ts";
import { explainCommand } from "../command-menu/reason.helper.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ENudge } from "../enums/nudge.enum.ts";
import { changeFrame, getFrameNumbers, readFrame } from "../group/frame.helper.ts";
import { readRepeated, repeatInGrid } from "../repeat/grid.helper.ts";
import { createMoveDrag } from "../tool/move-drag.helper.ts";
import { createResizeDrag } from "../tool/resize-drag.helper.ts";
import { createScaleDrag } from "../tool/scale-drag.helper.ts";
import { readHandled } from "../tool/subject.helper.ts";



const FREE = { shift: false, alt: false, mod: true };
const UNIT = { x: 3, y: 1080 / 448 };

/**
 * @description
 * Drag a handle of what is selected, from where it is
 *
 * @param handle - The handle
 * @param x - How far across, in canvas units
 * @param y - How far down, in canvas units
 */
function drag(handle: THandle, x: number, y: number): void {
  const made = createResizeDrag({ x: 0, y: 0 }, handle) ?? createScaleDrag({ x: 0, y: 0 }, handle);

  made?.move({ x: x * UNIT.x, y: y * UNIT.y }, FREE);
  made?.end();
}

/**
 * @description
 * Read the numbers of the frame around what is selected
 *
 * @returns Where it starts and how large it is
 */
function frame(): ReadonlyArray<number> {
  const { height, width, x, y } = getFrameNumbers(readFrame()!);

  return [x, y, width, height];
}

describe("what is ready-made as it is resized", () => {
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 1920, height: 1080 }, camera: { x: 0, y: 0, zoom: 1 } });
    editPiece(EPieceKind.BUTTON);
  });

  it("should follow a handle with its corners as round and its letters as large, as one step", () => {
    const disc = readTextDraw("button_top_left").textSize;

    drag(EHandle.BOTTOM_RIGHT, 40, 20);

    expect(frame()).toEqual([100, 100, 120, 44]);
    expect(readTextDraw("button_top_left").textSize).toEqual(disc);
    expect(readTextDraw("button_label").letterSize.y).toBeCloseTo(1.2, 5);
    expect(listByHand(useDocumentStore.getState().history.present.state, "button")).toEqual([]);

    useDocumentStore.getState().undo();

    expect(frame()).toEqual([100, 100, 80, 24]);
  });

  it("should be resized whole where it is a single TextDraw, and get its corners back", () => {
    for (const [kind, corner] of [[EPieceKind.PANEL, 0], [EPieceKind.PANEL, 224]] as const) {
      editPiece(kind, { corner }, { x: 100, y: 100 }, { x: 40, y: corner === 0 ? 30 : 40 * 3 * 448 / 1080 });

      expect(useDocumentStore.getState().selection).toHaveLength(1);
      expect(readHandled()).toMatchObject({ isScaled: true, handles: { length: 8 } });

      drag(EHandle.RIGHT, 20, 0);

      expect(readSaid().size.x).toBeCloseTo(60, 1);
      expect(frame().slice(0, 3)).toEqual([100, 100, 60]);
      expect(useDocumentStore.getState().history.present.state.textdraws.every(({ own }) => own === undefined)).toBe(true);
    }
  });

  it("should take the numbers of its frame as they are typed, however long its label is", () => {
    editPiece(EPieceKind.BUTTON, { text: "A label that is much longer than the button" });
    changeFrame("Resize", { width: 130 });

    expect(frame()).toEqual([100, 100, 130, 24]);

    changeFrame("Move", { x: 33.5 });

    expect([frame(), readSaid().place]).toEqual([[33.5, 100, 130, 24], { x: 33.5, y: 100 }]);
  });

  it("should stay a ring whichever side of one is resized", () => {
    editPiece(EPieceKind.RADIAL);
    changeFrame("Resize", { height: 128 });

    expect(frame()).toEqual([100, 100, 102.86, 128]);

    changeFrame("Resize", { width: 51.43 });

    expect(frame()[3]).toBeCloseTo(64, 1);

    drag(EHandle.RIGHT, 51.43, 0);

    expect(frame()[3]).toBeCloseTo(128, 0);
  });

  it("should be laid out anew in a group that is scaled, a ring as large as fits", () => {
    const both = putPiece(putPiece(nest(), EPieceKind.RADIAL), EPieceKind.PANEL, {}, { x: 300, y: 100 });

    useDocumentStore.getState().open(both);
    useDocumentStore.getState().select([], ["radial", "panel"]);
    drag(EHandle.RIGHT, 360, 0);

    expect(readSaid("panel").size).toEqual({ x: 320, y: 100 });
    expect(readSaid("radial").size.x).toBeCloseTo(64 * 1080 / 448 / 3, 2);
    expect(readTextDraw("panel_top_left").textSize.y).toBe(24);
  });

  it("should be resized and moved by the keys, by whole units and pixels of where it stands", () => {
    resizeSelection(EDirection.RIGHT, ENudge.SMALL);
    nudgeSelection(EDirection.LEFT, ENudge.SMALL);

    const { nudge } = useSettingsStore.getState().settings.canvas;

    expect(frame()).toEqual([100 - nudge, 100, 80 + nudge, 24]);

    nudgeSelection(EDirection.DOWN, ENudge.PIXEL);

    expect(readSaid().place.y * UNIT.y).toBeCloseTo(Math.ceil(100 * UNIT.y), 0);
  });

  it("should land on a round position as it is dragged by one of its corners", () => {
    useSettingsStore.getState().setCanvas({ round: true, roundStep: 1 });
    createMoveDrag({ x: 0, y: 0 }, "button_top_left")?.move({ x: 31, y: 0 }, FREE);

    expect(readSaid().place).toEqual({ x: 110, y: 100 });

    useDocumentStore.getState().cancelGesture();
  });

  it("should be aligned and repeated by its frame", () => {
    runCommand(ECommand.ALIGN_RIGHT);

    expect(frame()).toEqual([560, 100, 80, 24]);

    runCommand(ECommand.ALIGN_LEFT);

    const { document } = repeatInGrid(useDocumentStore.getState().history.present.state, { columns: 3, rows: 1, gap: { x: 5, y: 5 } }, readRepeated()!);

    expect(document.groups.map(({ piece }) => piece?.place.x)).toEqual([0, 85, 170]);
  });
});

describe("what is ready-made as it is mirrored", () => {
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 1920, height: 1080 } });
  });

  it("should have nothing in it to mirror", () => {
    editPiece(EPieceKind.PANEL, { corner: 0 });

    const { state } = useDocumentStore.getState().history.present;

    runCommand(ECommand.FLIP_HORIZONTALLY);

    expect(useDocumentStore.getState().history.present.state).toBe(state);
    expect(explainCommand(findCommand(ECommand.FLIP_HORIZONTALLY)!)).toBe("There is nothing in it to mirror");
  });

  it("should go to the other side of the group it is in, as it is", () => {
    const card = putPiece(nest("a"), EPieceKind.BUTTON);

    useDocumentStore.getState().open({ ...card, groups: [{ id: "card", name: "Card", group: null }, { ...card.groups[0]!, group: "card" }], textdraws: card.textdraws.map(textdraw => textdraw.id === "a" ? { ...textdraw, group: "card" } : textdraw) });
    useDocumentStore.getState().select([], ["card"]);
    runCommand(ECommand.FLIP_HORIZONTALLY);

    expect(readSaid().place).toEqual({ x: 0, y: 100 });
    expect(readTextDraw("a")).toMatchObject({ position: { x: 180 }, textSize: { x: -50 } });
    expect(listByHand(useDocumentStore.getState().history.present.state, "button")).toEqual([]);
  });
});
