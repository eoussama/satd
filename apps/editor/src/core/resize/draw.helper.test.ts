import type { ITextDraw } from "@satd/model";
import type { IRect } from "@satd/viewport";

import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";

import { createDocument, toFloat32 } from "@satd/model";
import { describe, expect, it } from "vitest";

import { layOut } from "../../test/layout.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { createNewTextDraw } from "../textdraw/textdraw.helper.ts";
import { putTextDraw, stretchTextDraw } from "./draw.helper.ts";
import { getFrameRect, getResizeFrame } from "./frame.helper.ts";



const FREE = { x: false, y: false };
const HELD = { x: true, y: true };

/**
 * @description
 * Draw a TextDraw of a kind into a rectangle of a screen
 *
 * @param kind - The kind
 * @param rect - The rectangle, in pixels of the screen
 * @param caught - On which axes its edges caught on something
 * @param step - The step numbers are rounded to
 * @param screen - The screen
 * @param screen.width - Its width
 * @param screen.height - Its height
 * @returns The TextDraw, and the rectangle it is seen in
 */
function draw(kind: TTextDrawKind, rect: IRect, caught = FREE, step: number | null = 1, screen = { width: 1920, height: 1080 }): readonly [textdraw: ITextDraw, seen: IRect] {
  const layout = layOut([], { screen });
  const created = createNewTextDraw(createDocument({ name: "Test" }), layout, kind, { x: 320, y: 224 });
  const drawn = stretchTextDraw(putTextDraw(created, rect, caught, layout, step), { x: rect.x + rect.width, y: rect.y + rect.height }, caught, layout, step);

  return [drawn, getFrameRect(getResizeFrame(drawn, layout)!)];
}

describe("drawing a TextDraw into a rectangle", () => {
  it("should give a sprite and a model preview the rectangle, in whole units", () => {
    const [sprite] = draw(ETextDrawKind.SPRITE, { x: 100, y: 200, width: 250, height: 100 });

    expect(sprite).toMatchObject({ position: { x: 33, y: 83 }, textSize: { x: 84, y: 41 } });
    expect(draw(ETextDrawKind.PREVIEW, { x: 30, y: 0, width: 300, height: 1080 })[0]).toMatchObject({ position: { x: 10, y: 0 }, textSize: { x: 100, y: 448 } });
  });

  it("should have the edges lie right where they caught on something, for a box with the pixels the game adds around it", () => {
    for (const kind of [ETextDrawKind.SPRITE, ETextDrawKind.BOX]) {
      for (const rect of [{ x: 100, y: 200, width: 250, height: 100 }, { x: 7, y: 3, width: 1500, height: 900 }, { x: 50, y: 50, width: 400, height: 3 }, { x: 50, y: 50, width: 3, height: 400 }]) {
        const [, seen] = draw(kind, rect, HELD);

        for (const side of ["x", "y", "width", "height"] as const) {
          expect(Math.abs(seen[side] - rect[side])).toBeLessThan(0.1);
        }
      }
    }
  });

  it("should give a box a right edge and a letter size, and the height of a click along with its letters", () => {
    const [box] = draw(ETextDrawKind.BOX, { x: 96, y: 96, width: 208, height: 108 }, FREE, 1, { width: 640, height: 448 });

    expect(box).toMatchObject({ text: "_", useBox: true, position: { x: 100, y: 100 }, letterSize: { x: 0, y: toFloat32(11.11) }, textSize: { x: 300, y: 100 } });
  });

  it("should give a text the width as the room its lines wrap in, and leave its letters as large as they start", () => {
    const [text, seen] = draw(ETextDrawKind.TEXT, { x: 300, y: 240, width: 600, height: 500 });

    // The shadow of the letters reaches two units further, and what is seen fills the rectangle.
    expect(text).toMatchObject({ position: { x: 100 }, textSize: { x: 298, y: 1280 }, letterSize: { x: toFloat32(0.48), y: toFloat32(1.12) } });
    expect(Math.abs(seen.y - 240)).toBeLessThan(1.3);
    expect(seen.width).toBeCloseTo(600, 0);
  });

  it("should keep every decimal that shows while numbers are not rounded", () => {
    const [sprite, seen] = draw(ETextDrawKind.SPRITE, { x: 100, y: 200, width: 250, height: 100 }, FREE, null);

    expect(sprite.position.x).toBeCloseTo(33.33, 2);
    expect(seen.width).toBeCloseTo(250, 1);
  });
});
