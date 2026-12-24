import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";
import { getCrossAxis } from "../../src/helpers/axis.helper.ts";



describe("getCrossAxis", () => {
  it("should give the y axis for the x axis, and the x axis for the y axis", () => {
    expect(getCrossAxis(EAxis.X)).toBe(EAxis.Y);
    expect(getCrossAxis(EAxis.Y)).toBe(EAxis.X);
  });
});
