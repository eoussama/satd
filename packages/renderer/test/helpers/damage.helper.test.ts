import type { IRectangle } from "@satd/layout";

import { describe, expect, it } from "vitest";

import { AREA_COUNT } from "../../src/consts/block.const.ts";
import { addArea } from "../../src/helpers/damage.helper.ts";
import { rectangleOf } from "../builders/command.builder.ts";
import { createRandom } from "../builders/scene.builder.ts";



describe("addArea", () => {
  it("should tell two parts far apart apart", () => {
    const areas: Array<IRectangle> = [];

    addArea(areas, rectangleOf(0, 0, 10, 10));
    addArea(areas, rectangleOf(500, 500, 510, 510));

    expect(areas).toEqual([rectangleOf(0, 0, 10, 10), rectangleOf(500, 500, 510, 510)]);
  });

  it("should take a part that lies in another, over it or beside it for one with it", () => {
    const areas: Array<IRectangle> = [];

    addArea(areas, rectangleOf(0, 0, 100, 20));
    addArea(areas, rectangleOf(20, 5, 40, 10));
    addArea(areas, rectangleOf(3, 2, 103, 22));
    addArea(areas, rectangleOf(110, 0, 200, 22));

    expect(areas).toEqual([rectangleOf(0, 0, 200, 22)]);
  });

  it("should hold every pixel it was given, in no more parts than are painted at once", () => {
    const random = createRandom(17);

    for (let round = 0; round < 40; round++) {
      const areas: Array<IRectangle> = [];
      const given = Array.from({ length: Math.floor(random() * 300) }, () => {
        const [left, top] = [Math.floor(random() * 1900), Math.floor(random() * 1060)];

        return rectangleOf(left, top, left + 1 + Math.floor(random() * 90), top + 1 + Math.floor(random() * 30));
      });

      given.forEach(area => addArea(areas, area));

      expect(areas.length).toBeLessThanOrEqual(AREA_COUNT);
      expect(given.every(({ left, top, right, bottom }) => areas.some(area => area.left <= left && area.top <= top && area.right >= right && area.bottom >= bottom))).toBe(true);
    }
  });
});
