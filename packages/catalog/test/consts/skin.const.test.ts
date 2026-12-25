import { describe, expect, it } from "vitest";

import { SKINS } from "../../src/consts/skin.const.ts";
import { EModelGroup } from "../../src/enums/model-group.enum.ts";
import { idsOf, range } from "../builders/number.builder.ts";



describe("the skins", () => {
  it("should be every number from 0 to 311 but 74, in order", () => {
    expect(idsOf(SKINS)).toEqual(range(0, 311, [74]));
  });

  it("should have the names people use, with the name of the game's file beside them", () => {
    expect(SKINS.find(skin => skin.id === 0)).toEqual({ id: 0, name: "Carl \"CJ\" Johnson (Main Character)", modelName: "cj", aliases: [], group: EModelGroup.SKIN });
    expect(SKINS.find(skin => skin.id === 271)?.modelName).toBe("ryder2");
    expect(SKINS.find(skin => skin.id === 311)?.modelName).toBe("dsherna");
  });
});
