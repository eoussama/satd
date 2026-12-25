import { describe, expect, it } from "vitest";

import { NAMED_OBJECTS } from "../../src/consts/object.const.ts";
import { EModelGroup } from "../../src/enums/model-group.enum.ts";
import { idsOf } from "../builders/number.builder.ts";



describe("the objects of the game that have a name", () => {
  it("should each be a number the game keeps for its objects, once and in order", () => {
    const ids = idsOf(NAMED_OBJECTS);

    expect(ids).toEqual(Array.from(new Set(ids)).sort((first, second) => first - second));
    expect(ids.every(id => id >= 615 && id <= 18630)).toBe(true);
    expect(NAMED_OBJECTS.find(object => object.id === 1210)).toEqual({ id: 1210, name: "Briefcase", modelName: "briefcase", aliases: [], group: EModelGroup.OBJECT });
  });
});
