import type { IRect } from "@satd/viewport";

import type { IDragKeys } from "../types/tool.type.ts";

import { undoLabel } from "@satd/history";
import { EPieceKind, EScope } from "@satd/model";
import { getUsualSize } from "@satd/piece";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { nest } from "../../test/groups.ts";
import { readSaid } from "../../test/pieces.ts";
import { PIECE_KINDS } from "../consts/piece.const.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { addPiece, createPieceDrag, placePiece } from "./place.helper.ts";



const KEYS: IDragKeys = { shift: false, alt: false, mod: false };

/**
 * @description
 * Tell where a place of the canvas is on the screen
 *
 * @param x - The place, in canvas units
 * @param y - The place, in canvas units
 * @returns The place, in world units
 */
function at(x: number, y: number): { x: number; y: number } {
  const unit = getUnitSize(useViewStore.getState().screen);

  return { x: x * unit.x, y: y * unit.y };
}

/**
 * @description
 * Read the frame of what is ready-made
 *
 * @param id - The group, or the only one there is unless given
 * @returns The frame, in canvas units
 */
function frame(id?: string): IRect {
  const { place, size } = readSaid(id);

  return { x: place.x, y: place.y, width: size.x, height: size.y };
}

/**
 * @description
 * Read the step an undo takes back
 *
 * @returns What it is called
 */
function step(): string | null {
  return undoLabel(useDocumentStore.getState().history);
}

describe("putting something ready-made on the canvas", () => {
  beforeEach(() => {
    useDocumentStore.getState().open(nest());
    useViewStore.setState({ screen: { width: 1920, height: 1080 } });
  });

  it("should draw it from corner to corner as one step, in round numbers, and select it as one", () => {
    const drag = createPieceDrag(EPieceKind.BUTTON, at(100.3, 50.2));

    drag.move(at(150.1, 70), KEYS);
    drag.move(at(200.4, 80.4), KEYS);
    expect(useToolStore.getState().drag?.readout).toBe("100 × 30");

    drag.end();
    expect(frame()).toEqual({ x: 100, y: 50, width: 100, height: 30 });
    expect(step()).toBe("Add rounded button");
    expect(useToolStore.getState().drag).toBeNull();

    const { selectedGroups, selection, undo } = useDocumentStore.getState();

    expect(selectedGroups).toEqual(["Rounded button"]);
    expect(selection).toHaveLength(7);

    undo();
    expect(useDocumentStore.getState().history.present.state.groups).toEqual([]);
  });

  it("should draw it from any of its corners, and have the one it began with stay", () => {
    for (const [x, y, expected] of [[40, 90, { x: 40, y: 90, width: 60, height: 10 }], [160, 20, { x: 100, y: 20, width: 60, height: 80 }], [40, 170, { x: 40, y: 100, width: 60, height: 70 }]] as const) {
      const drag = createPieceDrag(EPieceKind.PANEL, at(100, 100));

      drag.move(at(x, y), KEYS);
      expect(frame()).toEqual(expected);
      drag.cancel();
      expect(useDocumentStore.getState().history.present.state.groups).toEqual([]);
    }
  });

  it("should be as wide as it is high on the screen with Shift, and grow from the middle with Alt", () => {
    const drag = createPieceDrag(EPieceKind.WINDOW, at(200, 200));
    const unit = getUnitSize(useViewStore.getState().screen);

    drag.move(at(300, 210), { ...KEYS, shift: true });
    expect(frame().width * unit.x).toBeCloseTo(frame().height * unit.y, 3);
    expect(frame().width).toBe(100);

    drag.move(at(250, 230), { ...KEYS, alt: true });
    expect(frame()).toEqual({ x: 150, y: 170, width: 100, height: 60 });
    drag.cancel();
  });

  it("should draw a ring round whatever is held, from the corner it began with", () => {
    const drag = createPieceDrag(EPieceKind.RADIAL, at(200, 200));
    const unit = getUnitSize(useViewStore.getState().screen);

    drag.move(at(280, 205), KEYS);
    drag.end();

    const { height, width, x, y } = frame();

    expect([x, y].map(Math.round)).toEqual([200, 200]);
    expect(width).toBeCloseTo(80, 0);
    expect(width * unit.x).toBeCloseTo(height * unit.y, 1);
  });

  it("should be of the usual size for as long as the pointer goes nowhere, and where it is clicked", () => {
    for (const kind of PIECE_KINDS) {
      const usual = getUsualSize(kind, useViewStore.getState().screen);

      useDocumentStore.getState().open(nest());

      const drag = createPieceDrag(kind, at(60, 60));

      drag.move(at(60, 60), KEYS);
      expect(readSaid().size).toEqual(usual);
      drag.cancel();

      placePiece(kind, at(60.2, 59.8), true);
      expect([Math.round(readSaid().place.x), Math.round(readSaid().place.y)]).toEqual([60, 60]);
      expect(readSaid().size.x).toBeCloseTo(usual.x, 1);
    }
  });

  it("should catch on what is there, and on nothing with Control", () => {
    placePiece(EPieceKind.PANEL, at(100, 100), true);

    const [group] = useDocumentStore.getState().selectedGroups;

    placePiece(EPieceKind.FRAME, at(260.4, 200.3), false);
    expect(frame("Frame")).toMatchObject({ x: 260, y: 200 });
    placePiece(EPieceKind.BAR, at(261.4, 200.8), true);
    expect(frame("Progress bar")).toMatchObject({ x: 261, y: 201 });
    expect(group).toBe("Rounded rectangle");
  });

  it("should go into the group that was gone into, and be made for whom the settings say", () => {
    useDocumentStore.getState().open(nest({ G: ["a", "b"] }));
    useDocumentStore.getState().select(["a"]);
    useSettingsStore.getState().setEditor({ scope: EScope.PLAYER });
    placePiece(EPieceKind.FRAME, at(10, 10), true);

    const { groups, textdraws } = useDocumentStore.getState().history.present.state;

    expect(groups.find(({ id }) => id === "Frame")?.group).toBe("G");
    expect(textdraws.filter(({ group }) => group === "Frame").map(({ scope }) => scope)).toEqual(Array.from({ length: 4 }).fill(EScope.PLAYER));
  });

  it("should have names that are free, and not lie right on another one", () => {
    addPiece(EPieceKind.BUTTON);
    addPiece(EPieceKind.BUTTON);

    const { groups, textdraws } = useDocumentStore.getState().history.present.state;

    expect(groups.map(({ name }) => name)).toEqual(["Rounded button", "Rounded button 2"]);
    expect(new Set(textdraws.map(({ name }) => name)).size).toBe(14);
    expect(frame("Rounded button 2").x).toBeGreaterThan(frame("Rounded button").x);
    expect(step()).toBe("Add rounded button");
  });
});
