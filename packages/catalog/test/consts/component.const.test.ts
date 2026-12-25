import { describe, expect, it } from "vitest";

import { COMPONENTS } from "../../src/consts/component.const.ts";
import { EModelGroup } from "../../src/enums/model-group.enum.ts";
import { idsOf, range } from "../builders/number.builder.ts";



describe("the parts of vehicles", () => {
  it("should be every number from 1000 to 1193, in order", () => {
    expect(idsOf(COMPONENTS)).toEqual(range(1000, 1193));
  });

  it("should name the vehicle a part is for when it is for one alone", () => {
    expect(COMPONENTS.find(part => part.id === 1034)?.name).toBe("Alien Exhaust (Elegy)");
    expect(COMPONENTS.find(part => part.id === 1010)?.name).toBe("Nitro, 10 times");
    expect(COMPONENTS.every(part => part.group === EModelGroup.COMPONENT)).toBe(true);
  });
});
