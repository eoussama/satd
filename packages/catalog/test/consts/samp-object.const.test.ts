import { describe, expect, it } from "vitest";

import { SAMP_OBJECTS } from "../../src/consts/samp-object.const.ts";
import { EModelGroup } from "../../src/enums/model-group.enum.ts";
import { idsOf, range } from "../builders/number.builder.ts";



describe("the objects SA-MP adds", () => {
  it("should be 72 from 11682 on and 1,363 from 18631 on, with six numbers left out", () => {
    expect(idsOf(SAMP_OBJECTS)).toEqual([...range(11682, 11753), ...range(18631, 19999, [18860, 18861, 19199, 19275, 19276, 19596])]);
  });

  it("should have the names of the client's own definition file for people and game alike", () => {
    expect(SAMP_OBJECTS.every(object => object.name === object.modelName && object.group === EModelGroup.SAMP_OBJECT)).toBe(true);
    expect(SAMP_OBJECTS.find(object => object.id === 18631)?.name).toBe("NoModelFile");
    expect(SAMP_OBJECTS.find(object => object.id === 18846)?.name).toBe("UFO");
    expect(SAMP_OBJECTS.at(-1)).toMatchObject({ id: 19999, name: "CutsceneChair2" });
  });

  it("should have another name where people have one", () => {
    expect(SAMP_OBJECTS.find(object => object.id === 19130)).toMatchObject({ name: "ArrowType1", aliases: ["Arrow (type 1)"] });
  });

  it("should each have a name the game can keep: 19 characters at the most, all of them letters, digits and dashes", () => {
    expect(SAMP_OBJECTS.filter(object => !/^[\w-]{1,19}$/.test(object.modelName))).toEqual([]);
  });
});
