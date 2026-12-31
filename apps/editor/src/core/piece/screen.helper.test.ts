import type { TPieceKind, TPieceValues } from "@satd/model";

import { undoLabel } from "@satd/history";
import { EPieceKind } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { editPiece, readSaid } from "../../test/pieces.ts";
import { readPieces } from "./read.helper.ts";
import { explainClear, fitSelected, listUnfit } from "./screen.helper.ts";



/**
 * @description
 * Put something ready-made that is made for a wide screen on one, and look at another
 *
 * @param width - How wide the other screen is
 * @param height - How high it is
 * @param kind - What it is
 * @param values - What of its settings is not as it starts
 * @returns Whether it is made for a screen of another shape
 */
function isUnfit(width: number, height: number, kind: TPieceKind, values?: TPieceValues): boolean {
  useViewStore.setState({ screen: { width: 1920, height: 1080 } });
  editPiece(kind, values);
  useViewStore.setState({ screen: { width, height } });

  return listUnfit(readPieces(), { width, height }).length > 0;
}

describe("what is ready-made on another screen", () => {
  it("should be said of what has round corners, dots or lines, and of nothing else", () => {
    for (const kind of [EPieceKind.PANEL, EPieceKind.BUTTON, EPieceKind.WINDOW, EPieceKind.FRAME, EPieceKind.BAR, EPieceKind.RADIAL]) {
      expect(isUnfit(1024, 768, kind)).toBe(true);
    }

    expect(isUnfit(1024, 768, EPieceKind.PANEL, { corner: 0 })).toBe(false);
    expect(isUnfit(1024, 768, EPieceKind.BAR, { border: 0 })).toBe(false);
    expect(isUnfit(1024, 768, EPieceKind.GRADIENT)).toBe(false);
  });

  it("should not be said of one of the same shape, though it is a hair wider", () => {
    expect(isUnfit(1366, 768, EPieceKind.PANEL)).toBe(false);
    expect(isUnfit(3840, 2160, EPieceKind.PANEL)).toBe(false);
  });

  it("should be made for it in one step, in the frame it has, and a ring in as much of that as is round", () => {
    isUnfit(1024, 768, EPieceKind.BUTTON);

    const { place, size } = readSaid();

    fitSelected();
    expect(readSaid()).toMatchObject({ place, size, screen: { width: 1024, height: 768 } });
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Fit to the screen");
    expect(listUnfit(readPieces(), { width: 1024, height: 768 })).toEqual([]);

    isUnfit(1024, 768, EPieceKind.RADIAL);
    fitSelected();

    const ring = readSaid();

    expect(ring.size.x * 1024 / 640).toBeCloseTo(ring.size.y * 768 / 448, 1);
  });
});

describe("a color that can be seen through", () => {
  it("should be explained where parts of one color lie over each other", () => {
    const explain = (kind: TPieceKind, values: TPieceValues): string | null => {
      editPiece(kind, values);

      return explainClear(readPieces());
    };

    expect(explain(EPieceKind.PANEL, { color: 0x11223380 })).toBe("See-through, its parts show where they lie over each other. With corner 0 none do.");
    expect(explain(EPieceKind.WINDOW, { "bar-color": 0x11223380 })).not.toBeNull();
    expect(explain(EPieceKind.RADIAL, { background: 0x11223380, dots: "smooth" })).toContain("a smooth ring");
    expect(explain(EPieceKind.RADIAL, { background: 0x11223380 })).toBeNull();
    expect(explain(EPieceKind.PANEL, { color: 0x11223380, corner: 0 })).toBeNull();
    expect(explain(EPieceKind.PANEL, { color: 0x11223300 })).toBeNull();
    expect(explain(EPieceKind.BUTTON, { "text-color": 0x11223380 })).toBeNull();
    expect(explain(EPieceKind.GRADIENT, { from: 0x11223380 })).toBeNull();
  });
});
