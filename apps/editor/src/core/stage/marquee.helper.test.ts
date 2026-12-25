import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { layOut } from "../../test/layout.ts";
import { findInMarquee, toMarquee, toMarqueeTargets } from "./marquee.helper.ts";



const SPRITES = [100, 200, 300].map((x, index) => createTextDraw({ id: `s${index}`, name: `S${index}`, font: EFont.SPRITE, text: "hud:radardisc", position: { x, y: 100 }, textSize: { x: 50, y: 50 } }));

describe("a marquee", () => {
  it("should be the rectangle between two places, whichever way the pointer went", () => {
    expect(toMarquee({ x: 50, y: 60 }, { x: 10, y: 90 })).toEqual({ x: 10, y: 60, width: 40, height: 30 });
    expect(toMarquee({ x: 10, y: 60 }, { x: 50, y: 90 })).toEqual({ x: 10, y: 60, width: 40, height: 30 });
  });

  it("should select what it touches, and only what it encloses when asked", () => {
    const targets = toMarqueeTargets(SPRITES, layOut(SPRITES), () => false);

    // The first sprite takes 300 to 450 across the screen, the second 600 to 750, the third 900 to 1050, and all 241 to 362 down.
    const rect = { x: 440, y: 200, width: 500, height: 300 };

    expect(findInMarquee(targets, rect, false)).toEqual(["s0", "s1", "s2"]);
    expect(findInMarquee(targets, rect, true)).toEqual(["s1"]);
    expect(findInMarquee(targets, { ...rect, y: 400 }, false)).toEqual([]);
  });

  it("should not select what the pointer does not find", () => {
    const targets = toMarqueeTargets(SPRITES, layOut(SPRITES), id => id === "s1");

    expect(findInMarquee(targets, { x: 0, y: 0, width: 1920, height: 1080 }, false)).toEqual(["s0", "s2"]);
  });

  it("should select a text the game draws nothing of by the point it is at", () => {
    const empty = createTextDraw({ id: "a", name: "A", text: "", position: { x: 100, y: 100 } });
    const targets = toMarqueeTargets([empty], layOut([empty]), () => false);

    expect(findInMarquee(targets, { x: 290, y: 230, width: 20, height: 20 }, true)).toEqual(["a"]);
    expect(findInMarquee(targets, { x: 310, y: 230, width: 20, height: 20 }, false)).toEqual([]);
  });
});
