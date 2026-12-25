import { describe, expect, it } from "vitest";

import { HIGHLIGHT_DIRECTION, HIGHLIGHT_LIGHT } from "../../src/consts/gloss.const.ts";
import { SUN_DIRECTION } from "../../src/consts/state.const.ts";



describe("the gloss of a vehicle", () => {
  it("should add three quarters to the ambient light with the light of the highlights", () => {
    expect(HIGHLIGHT_LIGHT).toEqual({ ambient: 0.75, diffuse: 0.25, specular: 0.65 });
  });

  it("should have a highlight at its brightest halfway between the sun and the viewer, who is north of what is drawn", () => {
    const halfway = { x: SUN_DIRECTION.x, y: SUN_DIRECTION.y + 1, z: SUN_DIRECTION.z };
    const length = Math.hypot(halfway.x, halfway.y, halfway.z);

    expect(HIGHLIGHT_DIRECTION.x).toBeCloseTo(halfway.x / length, 12);
    expect(HIGHLIGHT_DIRECTION.y).toBeCloseTo(halfway.y / length, 12);
    expect(HIGHLIGHT_DIRECTION.z).toBeCloseTo(halfway.z / length, 12);
  });
});
