import type { IHudImage } from "../types/hud.type.ts";

import { EHudPart } from "@satd/hud";
import { describe, expect, it } from "vitest";
import { createRecordingContext } from "../../test/context.ts";
import { paintHudImages } from "./hud-painter.helper.ts";



const IMAGE: IHudImage = { part: EHudPart.HEALTH, isOver: false, rect: { x: 100, y: 50, width: 40, height: 10 }, image: document.createElement("canvas") };
const SCREEN = { width: 640, height: 448 };

describe("the pictures of the HUD on the stage", () => {
  it.each([[1, false], [0.5, true], [1.5, true], [2, false], [2.5, false]])("should be where they are on the screen at %s device pixels a pixel, smoothed only where that is no blur", (scale, isSmooth) => {
    const { calls, context } = createRecordingContext();

    paintHudImages(context, { x: 7, y: 9, width: SCREEN.width * scale, height: SCREEN.height * scale }, SCREEN, [IMAGE]);

    const [drawing] = calls.filter(call => call.method === "drawImage");

    expect(drawing?.args).toEqual([IMAGE.image, 7 + 100 * scale, 9 + 50 * scale, 40 * scale, 10 * scale]);
    expect(drawing?.state.imageSmoothingEnabled).toBe(isSmooth);
  });

  it("should not touch the canvas when there are none", () => {
    const { calls, context } = createRecordingContext();

    paintHudImages(context, { x: 0, y: 0, width: 640, height: 448 }, SCREEN, []);

    expect(calls).toEqual([]);
  });
});
