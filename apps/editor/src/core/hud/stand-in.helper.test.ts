import type { IContextCall } from "../../test/context.ts";

import { EFontSheet } from "@satd/fonts";
import { ARROW_SPRITE, NORTH_SPRITE, RING_SPRITE } from "@satd/hud";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRecordingContext } from "../../test/context.ts";
import { HUD_RIFLE, STAND_IN_PICTURE, STAND_IN_SHEET } from "../consts/hud-sample.const.ts";
import { drawStandInPictures, drawStandInSheets } from "./stand-in.helper.ts";



/**
 * @description
 * Every call the canvases of the stand-ins were given, in order
 */
let calls: Array<IContextCall>;

/**
 * @description
 * List the letters that were drawn, and the font each was drawn in
 *
 * @returns The letters, and the fonts with none twice
 */
function readLetters(): { readonly letters: string; readonly fonts: ReadonlyArray<unknown> } {
  const drawn = calls.filter(call => call.method === "fillText");

  return { letters: drawn.map(call => call.args[0]).join(""), fonts: [...new Set(drawn.map(call => call.state.font))] };
}

describe("what stands in for the pictures of the game", () => {
  beforeEach(() => {
    const recording = createRecordingContext();

    ({ calls } = recording);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(recording.context as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be a sheet for the digits and one for the stars, written in the letters of the editor", () => {
    const sheets = drawStandInSheets("Inter");

    expect([...sheets.keys()]).toEqual([EFontSheet.FONT1, EFontSheet.FONT2]);
    expect([...sheets.values()].every(({ width, height, alpha, pixels }) => width === STAND_IN_SHEET && height === STAND_IN_SHEET && alpha.length === STAND_IN_SHEET ** 2 && pixels === null)).toBe(true);
    expect(readLetters()).toEqual({ letters: "01234567890123456789S:", fonts: [`800 ${STAND_IN_SHEET / 8}px Inter`] });
  });

  it("should be a picture for the ring of the map, for its north, for the arrow and for the weapon", () => {
    const pictures = drawStandInPictures("Inter");

    expect([...pictures.keys()]).toEqual([RING_SPRITE, NORTH_SPRITE, ARROW_SPRITE, HUD_RIFLE.icon]);
    expect([...pictures.values()].every(({ width, height, pixels, hasAlpha }) => width === STAND_IN_PICTURE && height === STAND_IN_PICTURE && pixels.length === STAND_IN_PICTURE ** 2 * 4 && hasAlpha)).toBe(true);
    expect(readLetters().letters).toBe("N");
  });
});
