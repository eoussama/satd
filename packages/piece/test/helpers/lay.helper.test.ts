import { EPieceKind, PIECE_VERSION } from "@satd/model";
import { describe, expect, it } from "vitest";

import { createPiece, fitPiece, getUsualSize, layPiece } from "../../src/index.ts";
import { SCREEN, toShape } from "../fixtures/piece.fixture.ts";



describe("what is ready-made", () => {
  it("should start with the newest recipe, everything its kind can be set to, and a frame held in 32 bits", () => {
    expect(createPiece(EPieceKind.PANEL, { x: 10.1, y: 20 }, { x: 30, y: 40.2 }, SCREEN)).toEqual({
      kind: "panel",
      version: PIECE_VERSION,
      place: { x: Math.fround(10.1), y: 20 },
      size: { x: 30, y: Math.fround(40.2) },
      screen: { width: 1920, height: 1080 },
      values: { color: 0x1B2533FF, corner: 8 },
    });
  });

  it("should have a size it is put with where nobody draws it, which for a ring goes by the screen", () => {
    expect(getUsualSize(EPieceKind.BUTTON, SCREEN)).toEqual({ x: 80, y: 24 });
    expect(getUsualSize(EPieceKind.RADIAL, SCREEN)).toEqual({ x: Math.fround(51.4286), y: 64 });
    expect(getUsualSize(EPieceKind.RADIAL, { width: 640, height: 448 })).toEqual({ x: 64, y: 64 });
    expect(getUsualSize(EPieceKind.RADIAL, { width: 640, height: 480 })).toEqual({ x: Math.fround(68.5714), y: 64 });
  });

  it("should keep a frame it can have, and be the very thing it was then", () => {
    const [panel, ring] = [toShape(EPieceKind.PANEL, { size: [13, 77] }), toShape(EPieceKind.RADIAL)];

    expect(fitPiece(panel)).toBe(panel);
    expect(fitPiece(ring)).toBe(ring);
    expect(fitPiece({ ...ring, size: { x: 20, y: 64 } }).size.x).toBe(20);
    expect(fitPiece({ ...ring, size: { x: 20, y: 64 } }).size.y).toBeCloseTo(20 * 3 * 448 / 1080, 3);
  });

  it("should be laid out by the recipe it was made with, and the same each time", () => {
    const shape = toShape(EPieceKind.WINDOW);

    expect(layPiece(shape)).toEqual(layPiece({ ...shape }));
    expect(layPiece({ ...shape, version: 99 })).toEqual(layPiece(shape));
  });
});
