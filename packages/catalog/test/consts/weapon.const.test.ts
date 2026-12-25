import { describe, expect, it } from "vitest";

import { WEAPONS } from "../../src/consts/weapon.const.ts";
import { EModelGroup } from "../../src/enums/model-group.enum.ts";
import { idsOf, range } from "../builders/number.builder.ts";



describe("the weapons", () => {
  it("should be the models from 321 to 373 that the game declares, in order", () => {
    expect(idsOf(WEAPONS)).toEqual(range(321, 373, [329, 332, 340]));
  });

  it("should have the name of the game's file for the four nobody has a name for", () => {
    expect(WEAPONS.filter(weapon => weapon.name === weapon.modelName).map(weapon => weapon.id)).toEqual([327, 328, 345, 373]);
    expect(WEAPONS.find(weapon => weapon.id === 356)).toMatchObject({ name: "M4", modelName: "m4", aliases: ["M4 Assault Rifle"], group: EModelGroup.WEAPON });
  });
});
