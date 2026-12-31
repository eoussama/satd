import type { ITextDraw } from "@satd/model";

import type { ISample } from "../types/sample.type.ts";

import { createTextDraw, EFont } from "@satd/model";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useHudStore } from "../../state/hud.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { follow, openPainted } from "../../test/palettes.ts";
import { TEST_REPORT } from "../../test/report.ts";
import { EBackground } from "../enums/background.enum.ts";
import { ESampleKind } from "../enums/sample-kind.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { PREVIEWS } from "../preview/previews.helper.ts";
import { createSampler } from "./read.helper.ts";



/**
 * @description
 * Put TextDraws on a screen where a canvas unit is a pixel
 *
 * @param textdraws - What stands on it
 */
function fill(...textdraws: ReadonlyArray<Partial<ITextDraw> & { readonly name: string }>): void {
  useViewStore.setState({ screen: { width: 640, height: 448 } });
  useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: textdraws.map(({ name, ...init }) => createTextDraw({ id: name, name, shadow: 0, ...init })) }));
}

/**
 * @description
 * Read what is at a pixel
 *
 * @param x - Its column
 * @param y - Its row
 * @returns What is there
 */
function readAt(x: number, y: number): ISample {
  return createSampler(document.createElement("canvas").getContext("2d")!, "#000").read({ x, y });
}

/**
 * @description
 * Have a canvas give back what is drawn on it as far as these tests go: opaque pixels of one color
 *
 * @param color - Its red, green, blue and alpha, for all but the first look, which is at the black it was just filled with
 */
function giveBack(color: readonly [number, number, number, number]): void {
  let looks = 0;

  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => new Proxy({ canvas: document.createElement("canvas") }, {
    get: (target, name) => name === "getImageData"
      ? (_x: number, _y: number, width: number) => ({ data: Uint8ClampedArray.from({ length: width * 4 }, (_, index) => looks++ < 32 ? index % 4 === 3 ? 255 : 0 : color[index % 4]!) })
      : Reflect.get(target, name) ?? (() => {}),
    set: () => true,
  })) as unknown as typeof HTMLCanvasElement.prototype.getContext);
}

describe("what the color picker points at", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("should be a full block in the color of a letter, of a box and of a picture, with no file of the game", () => {
    fill(
      { name: "back", text: "_", useBox: true, boxColor: 0x10141FE0, position: { x: 100, y: 100 }, letterSize: { x: 0, y: 20 }, textSize: { x: 500, y: 0 } },
      { name: "title", text: "M", font: EFont.PRICEDOWN, color: 0xF2C14EFF, position: { x: 200, y: 150 }, letterSize: { x: 2, y: 8 } },
      { name: "icon", font: EFont.SPRITE, text: "LD_CARD:cd1c", color: 0x80808040, position: { x: 400, y: 150 }, textSize: { x: 40, y: 40 } },
      { name: "car", font: EFont.PREVIEW, color: 0xFFFFFFC0, position: { x: 450, y: 150 }, textSize: { x: 40, y: 40 } },
    );

    expect(readAt(120, 120)).toMatchObject({ kind: ESampleKind.BOX, name: "back", taken: { color: 0x10141FE0, isGiven: true } });
    expect(readAt(210, 190)).toMatchObject({ kind: ESampleKind.TEXT, name: "title", taken: { color: 0xF2C14EFF, isGiven: true } });
    expect(readAt(420, 170)).toMatchObject({ kind: ESampleKind.PICTURE, name: "icon", taken: { color: 0x80808040, isGiven: true } });
    expect(readAt(470, 170)).toMatchObject({ kind: ESampleKind.MODEL, name: "car", taken: { color: 0xFFFFFFC0, isGiven: true } });
  });

  it("should be the texel times the tint in the game view, and the tint alone in the outline view, whatever is known of the game", () => {
    fill({ name: "car", font: EFont.PREVIEW, color: 0xFF8040C0, position: { x: 450, y: 150 }, textSize: { x: 40, y: 40 } });
    PREVIEWS.set("car", { width: 1, height: 1, pixels: Uint8Array.of(0, 255, 255, 255) });
    useGameStore.getState().take(TEST_REPORT);
    expect(readAt(470, 170).taken).toEqual({ color: 0x008040C0, isGiven: true });

    useViewStore.getState().toggleOption(EViewOption.OUTLINE);
    expect(readAt(470, 170).taken).toEqual({ color: 0xFF8040C0, isGiven: true });
    PREVIEWS.clear();
  });

  it("should tell an outline and a shadow from the letters they are of", () => {
    for (const [init, kind] of [[{ outline: 4, shadow: 0 }, ESampleKind.OUTLINE], [{ outline: 0, shadow: 6 }, ESampleKind.SHADOW]] as const) {
      fill({ name: "title", text: "M", font: EFont.PRICEDOWN, color: 0xF2C14EFF, backgroundColor: 0x20406080, position: { x: 200, y: 150 }, letterSize: { x: 2, y: 8 }, ...init });

      const commands = readScreenLayout().list.commands;
      const { bottom, right } = commands.at(-1)!.rectangle;

      expect(readAt(Math.floor(right) + 2, Math.floor(bottom) - 20)).toMatchObject({ kind, name: "title", taken: { color: 0x20406080, isGiven: true } });
      expect(readAt(Math.floor(right) - 10, Math.floor(bottom) - 20).kind).toBe(ESampleKind.TEXT);
    }
  });

  it("should say which color of a palette it follows, by the very one it was painted with, and nothing of one that only is the same", () => {
    const [gold, ink, faint] = [follow("gold"), follow("ink"), follow("ink", 0x80)];

    openPainted([]);
    fill(
      { name: "back", text: "_", useBox: true, boxColor: 0x10141F80, color: 0xF2C14EFF, named: { boxColor: faint, color: gold }, position: { x: 100, y: 100 }, letterSize: { x: 0, y: 20 }, textSize: { x: 500, y: 0 } },
      { name: "title", text: "M", font: EFont.PRICEDOWN, color: 0xF2C14EFF, backgroundColor: 0x10141FFF, named: { color: gold, backgroundColor: ink }, outline: 4, position: { x: 200, y: 150 }, letterSize: { x: 2, y: 8 } },
      { name: "free", font: EFont.SPRITE, text: "LD_CARD:cd1c", color: 0xF2C14EFF, position: { x: 400, y: 150 }, textSize: { x: 40, y: 40 } },
      { name: "car", font: EFont.PREVIEW, color: 0xF2C14EFF, named: { color: gold }, position: { x: 450, y: 150 }, textSize: { x: 40, y: 40 } },
    );

    const { bottom, right } = readScreenLayout().list.commands.findLast(({ textdrawId }) => textdrawId === "title")!.rectangle;

    expect(readAt(120, 120).taken).toEqual({ color: 0x10141F80, isGiven: true, named: faint });
    expect(readAt(Math.floor(right) - 10, Math.floor(bottom) - 20)).toMatchObject({ kind: ESampleKind.TEXT, taken: { named: gold } });
    expect(readAt(Math.floor(right) + 2, Math.floor(bottom) - 20)).toMatchObject({ kind: ESampleKind.OUTLINE, taken: { named: ink } });
    expect(readAt(420, 170).taken).toEqual({ color: 0xF2C14EFF, isGiven: true });
    expect(readAt(470, 170)).toMatchObject({ kind: ESampleKind.MODEL, taken: { named: gold } });
  });

  it("should look through what is hidden, and find what is locked", () => {
    fill({ name: "back", text: "_", useBox: true, boxColor: 0xFF0000FF, position: { x: 100, y: 100 }, letterSize: { x: 0, y: 20 }, textSize: { x: 500, y: 0 } });
    useDocumentStore.getState().setLocked(["back"], true);
    expect(readAt(120, 120).name).toBe("back");

    useDocumentStore.getState().setHidden(["back"], true);
    expect(readAt(120, 120).kind).toBe(ESampleKind.BACKGROUND);
  });

  it("should be the color behind, which has no alpha of its own, and nothing on the checkerboard and off the screen", () => {
    fill();
    expect(readAt(10, 10)).toMatchObject({ kind: ESampleKind.BACKGROUND, taken: { color: 0x000000FF, isGiven: false } });

    useViewStore.getState().setBackground({ kind: EBackground.COLOR, color: 0x4C837300 });
    expect(readAt(10, 10).taken).toEqual({ color: 0x4C8373FF, isGiven: false });

    useViewStore.getState().setBackground({ kind: EBackground.CHECKERBOARD, color: 0 });
    expect(readAt(10, 10)).toMatchObject({ kind: ESampleKind.NOTHING, taken: null });

    useViewStore.getState().setBackground({ kind: EBackground.WHITE, color: 0 });
    expect([readAt(-1, 10), readAt(10, 448)].map(({ kind }) => kind)).toEqual([ESampleKind.NOTHING, ESampleKind.NOTHING]);
  });

  describe("where something of the HUD shows", () => {
    const image = document.createElement("canvas");
    const rect = { x: 100, y: 100, width: 50, height: 50 };

    beforeEach(() => {
      fill({ name: "back", text: "_", useBox: true, boxColor: 0xFF0000FF, position: { x: 100, y: 100 }, letterSize: { x: 0, y: 20 }, textSize: { x: 500, y: 0 } });
    });

    it("should be the pixel that shows, under the name it has: what SA-MP shows over the TextDraws, and what the game shows where there is none", () => {
      giveBack([76, 131, 115, 255]);
      useHudStore.getState().show([{ part: "money", isOver: false, rect: { ...rect, x: 20 }, image }, { part: "map", isOver: false, rect, image }]);
      expect(readAt(30, 110)).toMatchObject({ kind: ESampleKind.HUD, name: "Money", taken: { color: 0x4C8373FF, isGiven: false } });

      giveBack([76, 131, 115, 255]);
      expect(readAt(120, 120).name).toBe("back");

      giveBack([76, 131, 115, 255]);
      useHudStore.getState().show([{ part: "kills", isOver: true, rect, image }]);
      expect(readAt(120, 120)).toMatchObject({ kind: ESampleKind.HUD, name: "Kill list" });
    });

    it("should be what is under it where it is see-through", () => {
      giveBack([0, 0, 0, 20]);
      useHudStore.getState().show([{ part: "chat", isOver: true, rect, image }]);

      expect(readAt(120, 120).name).toBe("back");
    });

    it("should have no color to take in a browser that keeps its pixels to itself, where those of the TextDraws are there as ever", () => {
      useHudStore.getState().show([{ part: "chat", isOver: true, rect: { ...rect, x: 0, width: 150 }, image }]);

      expect(readAt(20, 120)).toMatchObject({ kind: ESampleKind.HUD, name: "Chat", taken: null, isKept: true });
      expect(readAt(120, 120)).toMatchObject({ name: "back", taken: { color: 0xFF0000FF, isGiven: true }, isKept: false });
    });
  });
});
