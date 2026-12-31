import type { IDocument, TPieceKind, TPieceValues } from "@satd/model";

import { createTextDraw, EPieceKind } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useViewStore } from "../../state/view.state.ts";
import { nest } from "../../test/groups.ts";
import { layOut } from "../../test/layout.ts";
import { putPiece } from "../../test/pieces.ts";
import { worldToCanvasRect } from "../view/units.helper.ts";
import { getJointBounds, listFraming, partByPiece } from "./joint.helper.ts";



const SCREENS = [{ width: 640, height: 480 }, { width: 1920, height: 1080 }, { width: 3840, height: 2160 }];

/**
 * @description
 * Measure all of a document
 *
 * @param document - The document
 * @param screen - The screen it is looked at on
 * @returns The rectangle around it, in canvas units with three decimals
 */
function measure(document: IDocument, screen = SCREENS[1]!): ReadonlyArray<number> {
  const { height, width, x, y } = worldToCanvasRect(getJointBounds(document.textdraws, layOut(document.textdraws, { screen }), document.groups)!, screen);

  return [x, y, width, height].map(value => Math.round(value * 1000) / 1000 + 0);
}

describe("the rectangle around several TextDraws", () => {
  beforeEach(() => {
    useViewStore.setState({ screen: SCREENS[1]! });
  });

  it.each<[TPieceKind, TPieceValues, ReadonlyArray<number>]>([
    [EPieceKind.PANEL, {}, [66, 22]],
    [EPieceKind.PANEL, { corner: 0 }, [66, 22]],
    [EPieceKind.PANEL, { corner: 224 }, [66, 22]],
    [EPieceKind.BUTTON, {}, [66, 22]],
    [EPieceKind.BUTTON, { text: "A label that is much longer than the button" }, [66, 22]],
    [EPieceKind.FRAME, {}, [66, 22]],
    [EPieceKind.GRADIENT, {}, [66, 22]],
    [EPieceKind.BAR, { full: 0 }, [66, 22]],
    [EPieceKind.WINDOW, {}, [66, 60]],
  ])("should be the frame of a %s set to %o, on whatever screen it is looked at", (kind, values, [width = 0, height = 0]) => {
    for (const at of [{ x: 248, y: 250 }, { x: 33.7, y: 12.3 }]) {
      for (const screen of SCREENS) {
        expect(measure(putPiece(nest(), kind, values, at, { x: width, y: height }), screen)).toEqual([at.x, at.y, width, height]);
      }
    }
  });

  it("should be that of the ring that is seen", () => {
    const [x, y, width, height] = measure(putPiece(nest(), EPieceKind.RADIAL, { "text": "Much longer than the ring is wide", "text-kind": "own" }, { x: 100, y: 50 }, { x: 300, y: 64 }));

    expect([x, y, width, height]).toEqual([224.286, 50, 51.429, 64]);
  });

  it("should hold a label that was put elsewhere by hand, and one that is asked for by itself", () => {
    const document = putPiece(nest(), EPieceKind.BUTTON, { text: "A label that is much longer than the button" });
    const moved = { ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "button_label" ? { ...textdraw, own: ["position"] as const, position: { x: 400, y: 400 } } : textdraw) };
    const label = document.textdraws.filter(({ id }) => id === "button_label");

    expect(measure(moved)[2]).toBeGreaterThan(200);
    expect(listFraming(document.textdraws, document.groups)).toHaveLength(6);
    expect(listFraming(label, document.groups)).toBe(label);
    expect(listFraming(document.textdraws, [])).toBe(document.textdraws);
  });

  it("should hold a disc that goes with nothing, or reaches further than a hair past what it goes with", () => {
    const flat = createTextDraw({ id: "flat", name: "flat", font: 4, text: "ld_spac:white", position: { x: 100, y: 100 }, textSize: { x: 50, y: 50 } });
    const disc = createTextDraw({ id: "disc", name: "disc", font: 4, text: "LD_BEAT:CHIT", position: { x: 94, y: 95 }, textSize: { x: 30, y: 30 } });

    expect(measure({ ...nest(), textdraws: [flat, disc] })).toEqual([99, 100, 51, 50]);
    expect(measure({ ...nest(), textdraws: [flat, { ...disc, position: { x: 94.7, y: 94.7 } }] })).toEqual([100, 100, 50, 50]);
    expect(measure({ ...nest(), textdraws: [disc, { ...disc, id: "b" }] })).toEqual([99, 100, 20, 20]);
    expect(getJointBounds([], layOut([], { screen: SCREENS[1]! }), [])).toBeNull();
  });
});

describe("what is told apart of TextDraws that stand together", () => {
  it("should be each by itself, but all the parts of what is ready-made as one", () => {
    const star = createTextDraw({ id: "star", name: "star", group: "bar" });
    const { groups, textdraws } = putPiece(putPiece(nest("a"), EPieceKind.BAR), EPieceKind.FRAME);
    const tell = (some: Parameters<typeof partByPiece>[0]): ReadonlyArray<ReadonlyArray<string>> => partByPiece(some, groups).map(thing => thing.map(({ id }) => id));

    expect(tell([...textdraws, star])).toEqual([["a"], ["bar_back", "bar_fill"], ["frame_top", "frame_bottom", "frame_left", "frame_right"], ["star"]]);
    expect(tell(textdraws.slice(0, 1))).toEqual([["a"]]);
    expect(partByPiece(textdraws, [])).toHaveLength(7);
  });
});
