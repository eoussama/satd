import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { listZones } from "./zone.helper.ts";



const SCREEN = { width: 640, height: 448 };

const TEXTDRAWS = [
  createTextDraw({ id: "buy", name: "Buy", text: "~g~Buy" }),
  createTextDraw({ id: "car", name: "Car", font: EFont.PREVIEW, text: "_", preview: { model: 411 } }),
  createTextDraw({ id: "box", name: "Box", text: "_", useBox: true }),
];

/**
 * @description
 * List what can be selected of the TextDraws of the test
 *
 * @param rectangles - Where the cursor is tested for some of them: left, top, right and bottom, by the id
 * @returns What can be selected
 */
function zones(rectangles: Readonly<Record<string, readonly [left: number, top: number, right: number, bottom: number]>>): ReturnType<typeof listZones> {
  return listZones(Object.entries(rectangles).map(([id, [left, top, right, bottom]]) => ({ id, rectangle: { left, top, right, bottom } })), TEXTDRAWS, SCREEN);
}

describe("what a player can select", () => {
  it("should come in the order of the screen, each called by its name and by what it shows", () => {
    const found = zones({ buy: [300, 100, 400, 120], car: [100, 100, 200, 120], box: [100, 10, 200, 30] });

    expect(found.map(({ label }) => label)).toEqual(["Box", "Car, Infernus (411)", "Buy, ~g~Buy"]);
    expect(found[0]).toEqual({ id: "box", label: "Box", rect: { x: 100, y: 10, width: 100, height: 20 }, isHit: true, place: { x: 150, y: 20 } });
  });

  it("should be cut at the edges of the screen, and left out beyond them", () => {
    const found = zones({ buy: [600, 400, 2560, 2560], car: [640, 0, 700, 100] });

    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ rect: { x: 600, y: 400, width: 40, height: 48 }, place: { x: 620, y: 424 } });
  });

  it("should tell of one that is never hit, the right way around and with no place to click", () => {
    const found = zones({ buy: [300, 100, 200, 120], car: [100, 200, 200, 200] });

    expect(found.map(({ rect, isHit, place }) => ({ rect, isHit, place }))).toEqual([
      { rect: { x: 200, y: 100, width: 100, height: 20 }, isHit: false, place: null },
      { rect: { x: 100, y: 200, width: 100, height: 0 }, isHit: false, place: null },
    ]);
  });

  it("should tell of one others win every click over that it is hit, and that no click names it", () => {
    expect(zones({ buy: [100, 100, 200, 120], box: [0, 0, 640, 448] }).find(({ id }) => id === "buy")).toMatchObject({ isHit: true, place: null });
  });
});
