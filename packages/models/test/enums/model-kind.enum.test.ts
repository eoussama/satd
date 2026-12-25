import { describe, expect, it } from "vitest";

import { EModelKind } from "../../src/enums/model-kind.enum.ts";



describe("the kinds of model", () => {
  it("should name each kind by the section of a definition file that declares it", () => {
    expect(EModelKind).toEqual({
      OBJECT: "objs",
      TIMED_OBJECT: "tobj",
      WEAPON: "weap",
      CLUMP: "hier",
      ANIMATED_CLUMP: "anim",
      VEHICLE: "cars",
      SKIN: "peds",
    });
  });

  it("should hold names of four characters, which is all the game looks at to open a section", () => {
    expect(Object.values(EModelKind).every(name => name.length === 4)).toBe(true);
  });
});
